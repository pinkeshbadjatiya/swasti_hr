// File: api/save.js
const ALLOWED_IMAGE_HOSTS = new Set(['i.ibb.co', 'ibb.co', 'image.ibb.co']);

function isAllowedImageUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') return false;
        const host = parsed.hostname.toLowerCase();
        return ALLOWED_IMAGE_HOSTS.has(host) || host.endsWith('.ibb.co');
    } catch {
        return false;
    }
}

function decodeBase64JsonArray(b64) {
    if (typeof b64 !== 'string' || !b64.trim()) return [];
    try {
        const clean = b64.includes(',') ? b64.split(',')[1] : b64;
        const parsed = JSON.parse(Buffer.from(clean, 'base64').toString('utf8'));
        return Array.isArray(parsed)
            ? parsed.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim())
            : [];
    } catch {
        return [];
    }
}

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    if (!GITHUB_TOKEN) {
        return res.status(500).json({ error: 'Server configuration error: GITHUB_TOKEN is not set.' });
    }

    const REPO = process.env.GITHUB_REPO || 'pinkeshbadjatiya/swasti_hr';
    const BRANCH = process.env.GITHUB_BRANCH || 'main';

    const {
        patientName,
        metadataBase64,
        beforeImgUrl,
        afterImgUrl,
        combinedImgUrl,
        updatedDiseasesBase64,
        updatedTreatmentsBase64
    } = req.body || {};

    if (typeof patientName !== 'string' || !patientName.trim()) {
        return res.status(400).json({ error: 'Invalid or missing patientName.' });
    }
    if (typeof metadataBase64 !== 'string' || !metadataBase64.trim()) {
        return res.status(400).json({ error: 'Invalid or missing metadataBase64.' });
    }
    if (!isAllowedImageUrl(beforeImgUrl) || !isAllowedImageUrl(afterImgUrl) || !isAllowedImageUrl(combinedImgUrl)) {
        return res.status(400).json({ error: 'Invalid image URL. Only HTTPS ImgBB image URLs are allowed.' });
    }

    const cleanName = patientName.trim();
    const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'anonymous';
    const folderName = `${Date.now()}-${slug}`;
    const basePath = `data/before-and-after/${folderName}`;

    const githubHeaders = {
        'Authorization': `Bearer ${GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'swasti-hr-app'
    };

    // Helper: Fetch image from URL and convert to Base64 for GitHub
    async function fetchImageAsBase64(url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to download image (${response.status}): ${response.statusText}`);
        const contentType = response.headers.get('content-type') || '';
        if (contentType && !contentType.startsWith('image/')) {
            throw new Error(`Expected image content-type, received ${contentType}`);
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer).toString('base64');
    }

    // Helper: Get existing GitHub file metadata/content
    async function getGitHubFile(path) {
        const getRes = await fetch(
            `https://api.github.com/repos/${REPO}/contents/${path}?ref=${encodeURIComponent(BRANCH)}`,
            { headers: githubHeaders }
        );
        if (!getRes.ok) return null;
        return await getRes.json();
    }

    // Helper: Save file to GitHub
    async function updateGitHubFile(path, contentBase64, message, existingSha = undefined) {
        let sha = existingSha;
        if (sha === undefined) {
            const existing = await getGitHubFile(path);
            sha = existing ? existing.sha : null;
        }

        const cleanContent = contentBase64.includes(',') ? contentBase64.split(',')[1] : contentBase64;
        const body = { message, content: cleanContent, branch: BRANCH };
        if (sha) body.sha = sha;

        const putRes = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
            method: 'PUT',
            headers: { ...githubHeaders, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (!putRes.ok) {
            const errText = await putRes.text().catch(() => putRes.statusText);
            throw new Error(`Failed to save ${path} (${putRes.status}): ${errText}`);
        }
    }

    // Helper: Safely merge new tags with current GitHub tags so stale clients cannot wipe existing tags
    async function mergeAndSaveTags(path, incomingBase64, message) {
        const incomingTags = decodeBase64JsonArray(incomingBase64);
        if (incomingTags.length === 0) return;

        const existing = await getGitHubFile(path);
        let existingTags = [];
        if (existing && existing.content) {
            try {
                const parsed = JSON.parse(Buffer.from(existing.content, 'base64').toString('utf8'));
                if (Array.isArray(parsed)) existingTags = parsed;
            } catch {
                existingTags = [];
            }
        }

        const merged = [...new Set([...existingTags, ...incomingTags])];
        if (merged.length === existingTags.length && existing) {
            return; // No new tags to add; skip unnecessary commit
        }

        const mergedBase64 = Buffer.from(JSON.stringify(merged, null, 2) + '\n', 'utf8').toString('base64');
        await updateGitHubFile(path, mergedBase64, message, existing ? existing.sha : null);
    }

    try {
        // 1. Download images from ImgBB in parallel
        const [beforeBase64, afterBase64, combinedBase64] = await Promise.all([
            fetchImageAsBase64(beforeImgUrl),
            fetchImageAsBase64(afterImgUrl),
            fetchImageAsBase64(combinedImgUrl)
        ]);

        // 2. Save Patient Images & Meta to GitHub (sequential to avoid branch HEAD 409 conflicts)
        await updateGitHubFile(`${basePath}/metadata.json`, metadataBase64, `Add metadata for ${cleanName}`, null);
        await updateGitHubFile(`${basePath}/before.jpg`, beforeBase64, `Add before image for ${cleanName}`, null);
        await updateGitHubFile(`${basePath}/after.jpg`, afterBase64, `Add after image for ${cleanName}`, null);
        await updateGitHubFile(`${basePath}/combined.jpg`, combinedBase64, `Add combined image for ${cleanName}`, null);

        // 3. Merge & Update Global Tag Repositories
        await mergeAndSaveTags('resources/disease-tags.json', updatedDiseasesBase64, 'Update aggregate disease tags');
        await mergeAndSaveTags('resources/treatment-tags.json', updatedTreatmentsBase64, 'Update aggregate treatment tags');

        res.status(200).json({ success: true, id: folderName, message: 'Saved successfully!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
