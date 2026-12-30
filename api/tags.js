// File: api/tags.js
export default async function handler(req, res) {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    const REPO = process.env.GITHUB_REPO || 'pinkeshbadjatiya/swasti_hr';
    const BRANCH = process.env.GITHUB_BRANCH || 'main';

    const headers = {
        'Accept': 'application/vnd.github.v3.raw',
        'User-Agent': 'swasti-hr-app'
    };
    if (GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
    }

    const fetchTags = async (filename) => {
        const url = `https://api.github.com/repos/${REPO}/contents/resources/${encodeURIComponent(filename)}.json?ref=${encodeURIComponent(BRANCH)}`;
        try {
            const response = await fetch(url, { headers });
            if (response.ok) {
                const parsed = await response.json();
                return Array.isArray(parsed) ? parsed : [];
            }
        } catch (e) {
            console.error(`Error fetching ${filename}:`, e);
        }
        return []; // Return empty if file doesn't exist yet
    };

    const [diseaseTags, treatmentTags] = await Promise.all([
        fetchTags('disease-tags'),
        fetchTags('treatment-tags')
    ]);

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ diseaseTags, treatmentTags });
}
