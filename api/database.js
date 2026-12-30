export default async function handler(req, res) {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    const REPO = process.env.GITHUB_REPO || 'pinkeshbadjatiya/swasti_hr';
    const BRANCH = process.env.GITHUB_BRANCH || 'main';

    const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'swasti-hr-app'
    };
    if (GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
    }

    try {
        const response = await fetch(
            `https://api.github.com/repos/${REPO}/contents/data/before-and-after?ref=${encodeURIComponent(BRANCH)}`,
            { headers }
        );

        if (!response.ok) {
            if (response.status === 404) {
                res.setHeader('Cache-Control', 'no-store');
                return res.status(200).json([]); // Folder doesn't exist yet
            }
            throw new Error(`GitHub API Error (${response.status}): ${response.statusText}`);
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json([]);
        }

        // Filter only directories (patient folders)
        const patients = data
            .filter(item => item.type === 'dir')
            .map(item => {
                const encodedPath = item.path.split('/').map(encodeURIComponent).join('/');
                const rawBase = `https://raw.githubusercontent.com/${REPO}/${encodeURIComponent(BRANCH)}/${encodedPath}`;
                return {
                    id: item.name,
                    metadataUrl: `${rawBase}/metadata.json`,
                    beforeUrl: `${rawBase}/before.jpg`,
                    afterUrl: `${rawBase}/after.jpg`,
                    combinedUrl: `${rawBase}/combined.jpg`
                };
            });

        res.setHeader('Cache-Control', 'no-store');
        res.status(200).json(patients);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
