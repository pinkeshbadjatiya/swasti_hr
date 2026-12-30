// --- STATE & TABS ---
let dbLoaded = false;
let patientsList = [];
let globalDiseaseTags = [];
let globalTreatmentTags = [];

let beforeSrc = null;
let afterSrc = null;

const selectedTags = {
    disease: [],
    treatment: []
};

let currentPage = 1;
const ITEMS_PER_PAGE = 12;

document.addEventListener('DOMContentLoaded', fetchTags);

// UTF-8 safe Base64 encoder (avoids btoa InvalidCharacterError on non-Latin1 characters)
function toBase64UTF8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function formatDateSafe(value) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? 'Unknown date' : d.toLocaleDateString();
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = src;
    });
}

function drawImageContained(ctx, img, boxX, boxY, boxW, boxH) {
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    if (!imgW || !imgH) return;

    const scale = Math.min(boxW / imgW, boxH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const offsetX = boxX + (boxW - drawW) / 2;
    const offsetY = boxY + (boxH - drawH) / 2;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    clearWorkspace();

    if (tabName === 'upload') {
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
        document.getElementById('uploadTab').classList.add('active');
    } else if (tabName === 'database') {
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
        document.getElementById('databaseTab').classList.add('active');
        if (!dbLoaded) fetchDatabase();
    } else if (tabName === 'gallery') {
        document.querySelector('.tab-btn:nth-child(3)').classList.add('active');
        document.getElementById('galleryTab').classList.add('active');
        if (!dbLoaded) fetchDatabase().then(renderGallery);
        else renderGallery();
    }
}

function clearWorkspace() {
    beforeSrc = null;
    afterSrc = null;
    document.getElementById('beforeInput').value = '';
    document.getElementById('afterInput').value = '';

    const beforePreview = document.getElementById('beforePreview');
    const afterPreview = document.getElementById('afterPreview');
    beforePreview.style.display = 'none';
    afterPreview.style.display = 'none';
    beforePreview.removeAttribute('src');
    afterPreview.removeAttribute('src');

    document.getElementById('patientSelect').value = '';
    document.getElementById('patientMeta').style.display = 'none';
    document.getElementById('metaDetails').textContent = '';

    document.getElementById('var1').style.display = 'none';
    document.getElementById('var2').style.display = 'none';
    document.getElementById('var3').style.display = 'none';
    document.getElementById('saveContainer').style.display = 'none';

    ['beforeImg1', 'afterImg1', 'beforeImg2', 'afterImg2', 'beforeImg3', 'afterImg3'].forEach(id => {
        const el = document.getElementById(id);
        el.removeAttribute('src');
        el.style.filter = 'none';
    });

    document.getElementById('brightnessSlider').value = 100;
    document.getElementById('contrastSlider').value = 100;
    document.getElementById('brightVal').textContent = '100';
    document.getElementById('contrastVal').textContent = '100';
    document.getElementById('wipeSlider').value = 50;
    document.getElementById('sliderLine').style.left = '50%';
    document.getElementById('beforeImg3').style.clipPath = 'inset(0 50% 0 0)';
}

// --- DYNAMIC TAGS LOGIC ---
async function fetchTags() {
    try {
        const res = await fetch('/api/tags');
        if (res.ok) {
            const data = await res.json();
            globalDiseaseTags = Array.isArray(data.diseaseTags) ? data.diseaseTags : [];
            globalTreatmentTags = Array.isArray(data.treatmentTags) ? data.treatmentTags : [];
            populateDatalist('diseaseList', globalDiseaseTags);
            populateDatalist('treatmentList', globalTreatmentTags);
        }
    } catch (e) {
        console.error('Could not load tags', e);
    }
}

function populateDatalist(id, array) {
    const dl = document.getElementById(id);
    dl.innerHTML = '';
    array.forEach(tag => {
        const opt = document.createElement('option');
        opt.value = tag;
        dl.appendChild(opt);
    });
}

// --- DATABASE & GALLERY LOGIC ---
async function fetchDatabase() {
    const select = document.getElementById('patientSelect');
    select.innerHTML = '<option value="">Loading...</option>';
    try {
        const res = await fetch('/api/database');
        if (!res.ok) throw new Error('Failed to load');
        const rawList = await res.json();

        // Map and Sort (Newest First based on timestamp in folder name)
        patientsList = (Array.isArray(rawList) ? rawList : []).map(p => {
            const parts = String(p.id || '').split('-');
            const parsedTs = parseInt(parts[0], 10);
            const timestamp = Number.isFinite(parsedTs) ? parsedTs : 0;
            const name = parts.slice(1).filter(Boolean).join(' ').trim() || 'Unknown';
            const dateStr = timestamp ? formatDateSafe(timestamp) : 'Unknown date';
            return {
                ...p,
                rawName: name,
                displayName: `${name.toUpperCase()} (${dateStr})`,
                timestamp
            };
        }).sort((a, b) => b.timestamp - a.timestamp);

        currentPage = 1;
        select.innerHTML = '';
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = '-- Select Patient --';
        select.appendChild(defaultOpt);

        patientsList.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.displayName;
            select.appendChild(opt);
        });
        dbLoaded = true;
    } catch (e) {
        console.error('Failed to load database:', e);
        patientsList = [];
        select.innerHTML = '<option value="">Error loading patients</option>';
    }
}

function appendMetaRow(container, label, value) {
    const row = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    row.appendChild(strong);
    row.appendChild(document.createTextNode(value));
    container.appendChild(row);
}

async function loadPatient(folderId) {
    if (!folderId) {
        clearWorkspace();
        return;
    }
    const patient = patientsList.find(p => p.id === folderId);
    if (!patient) return;

    const metaBox = document.getElementById('patientMeta');
    const metaDetails = document.getElementById('metaDetails');
    metaDetails.textContent = '';

    try {
        const metaRes = await fetch(patient.metadataUrl);
        if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status}`);
        const meta = await metaRes.json();

        const diseases = Array.isArray(meta.diseaseTags) && meta.diseaseTags.length
            ? meta.diseaseTags.join(', ')
            : 'N/A';
        const treatments = Array.isArray(meta.treatmentTags) && meta.treatmentTags.length
            ? meta.treatmentTags.join(', ')
            : 'N/A';

        appendMetaRow(metaDetails, 'Name', meta.patientName || patient.rawName);
        appendMetaRow(metaDetails, 'Diseases', diseases);
        appendMetaRow(metaDetails, 'Treatments', treatments);
        appendMetaRow(metaDetails, 'Date', formatDateSafe(meta.dateSaved));
        metaBox.style.display = 'block';
    } catch (e) {
        console.error('Failed to load patient metadata:', e);
        metaDetails.textContent = 'Metadata unavailable for this case.';
        metaBox.style.display = 'block';
    }

    setImages(patient.beforeUrl, patient.afterUrl);
}

function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = '';

    const totalPages = Math.max(1, Math.ceil(patientsList.length / ITEMS_PER_PAGE));
    currentPage = Math.max(1, Math.min(currentPage, totalPages));

    if (patientsList.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.style.color = '#666';
        emptyMsg.textContent = 'No patients saved yet.';
        grid.appendChild(emptyMsg);

        document.getElementById('pageIndicator').textContent = 'Page 1 of 1';
        document.getElementById('prevPage').disabled = true;
        document.getElementById('nextPage').disabled = true;
        return;
    }

    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = patientsList.slice(start, end);

    pageItems.forEach(p => {
        const combinedUrl = p.combinedUrl || p.beforeUrl.replace('before.jpg', 'combined.jpg');

        const card = document.createElement('div');
        card.className = 'gallery-card';

        const img = document.createElement('img');
        img.src = combinedUrl;
        img.alt = p.rawName;
        img.crossOrigin = 'anonymous';
        img.addEventListener('click', () => {
            switchTab('database');
            document.getElementById('patientSelect').value = p.id;
            loadPatient(p.id);
        });

        const heading = document.createElement('h4');
        heading.textContent = p.rawName.toUpperCase();

        const dateP = document.createElement('p');
        dateP.textContent = p.timestamp ? formatDateSafe(p.timestamp) : 'Unknown date';

        card.appendChild(img);
        card.appendChild(heading);
        card.appendChild(dateP);
        grid.appendChild(card);
    });

    document.getElementById('pageIndicator').textContent = `Page ${currentPage} of ${totalPages}`;
    document.getElementById('prevPage').disabled = currentPage <= 1;
    document.getElementById('nextPage').disabled = currentPage >= totalPages;
}

function changePage(dir) {
    const totalPages = Math.max(1, Math.ceil(patientsList.length / ITEMS_PER_PAGE));
    const next = Math.max(1, Math.min(currentPage + dir, totalPages));
    if (next === currentPage) return;
    currentPage = next;
    renderGallery();
}

// --- TAGS UI LOGIC ---
function addTagForKey(key, rawValue, container, input) {
    const val = String(rawValue || '').replace(/,/g, '').trim();
    if (val && !selectedTags[key].includes(val)) {
        selectedTags[key].push(val);
        renderTags(container, input, key);
    }
    input.value = '';
}

function setupTagInput(inputId, containerId, key) {
    const input = document.getElementById(inputId);
    const container = document.getElementById(containerId);

    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTagForKey(key, input.value, container, input);
        }
    });
    input.addEventListener('change', () => addTagForKey(key, input.value, container, input));
}

function renderTags(container, input, key) {
    container.querySelectorAll('.tag-pill').forEach(el => el.remove());
    selectedTags[key].forEach(tag => {
        const pill = document.createElement('div');
        pill.className = 'tag-pill';
        pill.appendChild(document.createTextNode(`${tag} `));

        const removeBtn = document.createElement('span');
        removeBtn.textContent = '✕';
        removeBtn.setAttribute('role', 'button');
        removeBtn.setAttribute('aria-label', `Remove ${tag}`);
        removeBtn.addEventListener('click', () => {
            selectedTags[key] = selectedTags[key].filter(t => t !== tag);
            renderTags(container, input, key);
        });

        pill.appendChild(removeBtn);
        container.insertBefore(pill, input);
    });
}

setupTagInput('diseaseTagInput', 'diseaseTagContainer', 'disease');
setupTagInput('treatmentTagInput', 'treatmentTagContainer', 'treatment');

// --- IMAGE HANDLING & VIEWER ---
const beforeInput = document.getElementById('beforeInput');
const afterInput = document.getElementById('afterInput');

function handleImageUpload(event, type) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const src = e.target.result;
            if (type === 'before') {
                const preview = document.getElementById('beforePreview');
                preview.src = src;
                preview.style.display = 'block';
                beforeSrc = src;
            } else {
                const preview = document.getElementById('afterPreview');
                preview.src = src;
                preview.style.display = 'block';
                afterSrc = src;
            }
            if (beforeSrc && afterSrc) setImages(beforeSrc, afterSrc);
        };
        reader.readAsDataURL(file);
    }
}

beforeInput.addEventListener('change', (e) => handleImageUpload(e, 'before'));
afterInput.addEventListener('change', (e) => handleImageUpload(e, 'after'));

function setImages(bSrc, aSrc) {
    beforeSrc = bSrc;
    afterSrc = aSrc;

    const imgB2 = document.getElementById('beforeImg2');
    const imgA2 = document.getElementById('afterImg2');
    const isUploadTab = document.getElementById('uploadTab').classList.contains('active');

    let loadedCount = 0;
    const onViewerImgReady = () => {
        loadedCount += 1;
        if (loadedCount === 2 && isUploadTab) {
            autoAdjustLighting();
        }
    };

    if (isUploadTab) {
        imgB2.onload = onViewerImgReady;
        imgA2.onload = onViewerImgReady;
    } else {
        imgB2.onload = null;
        imgA2.onload = null;
    }

    ['beforeImg1', 'beforeImg2', 'beforeImg3'].forEach(id => {
        document.getElementById(id).src = bSrc;
    });
    ['afterImg1', 'afterImg2', 'afterImg3'].forEach(id => {
        document.getElementById(id).src = aSrc;
    });

    document.getElementById('var1').style.display = 'block';
    document.getElementById('var3').style.display = 'block';

    if (isUploadTab) {
        document.getElementById('var2').style.display = 'block';
        document.getElementById('saveContainer').style.display = 'block';
        if (imgB2.complete && imgB2.naturalWidth > 0 && imgA2.complete && imgA2.naturalWidth > 0) {
            autoAdjustLighting();
        }
    } else {
        document.getElementById('var2').style.display = 'none';
        document.getElementById('saveContainer').style.display = 'none';
    }
}

function getImageStats(imgEl) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 100;
    canvas.height = 100;
    try {
        ctx.drawImage(imgEl, 0, 0, 100, 100);
        const imgData = ctx.getImageData(0, 0, 100, 100).data;
        let totalLuma = 0;
        for (let i = 0; i < imgData.length; i += 4) {
            totalLuma += (0.299 * imgData[i]) + (0.587 * imgData[i + 1]) + (0.114 * imgData[i + 2]);
        }
        return { avgLuminance: totalLuma / 10000 };
    } catch (e) {
        return { avgLuminance: 128 };
    }
}

function autoAdjustLighting() {
    const imgB = document.getElementById('beforeImg2');
    const imgA = document.getElementById('afterImg2');
    if (!imgB.complete || !imgA.complete || imgB.naturalWidth === 0 || imgA.naturalWidth === 0) return;

    const lumaB = getImageStats(imgB).avgLuminance;
    const lumaA = getImageStats(imgA).avgLuminance;
    const ratio = lumaA > 0 ? (lumaB / lumaA) * 100 : 100;
    const clamped = Number.isFinite(ratio) ? Math.max(50, Math.min(150, ratio)) : 100;

    document.getElementById('brightnessSlider').value = Math.round(clamped);
    updateLighting();
}

function updateLighting() {
    const b = document.getElementById('brightnessSlider').value;
    const c = document.getElementById('contrastSlider').value;
    document.getElementById('brightVal').textContent = Math.round(b);
    document.getElementById('contrastVal').textContent = Math.round(c);
    document.getElementById('afterImg2').style.filter = `brightness(${b}%) contrast(${c}%)`;
    document.getElementById('afterImg3').style.filter = `brightness(${b}%) contrast(${c}%)`;
}

document.getElementById('brightnessSlider').addEventListener('input', updateLighting);
document.getElementById('contrastSlider').addEventListener('input', updateLighting);
document.getElementById('wipeSlider').addEventListener('input', (e) => {
    document.getElementById('beforeImg3').style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`;
    document.getElementById('sliderLine').style.left = `${e.target.value}%`;
});

// --- SAVE & LABEL CANVAS LOGIC ---
function openSaveModal() { document.getElementById('saveModal').style.display = 'flex'; }
function closeSaveModal() { document.getElementById('saveModal').style.display = 'none'; }

document.getElementById('saveModal').addEventListener('click', (e) => {
    if (e.target.id === 'saveModal') closeSaveModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('saveModal').style.display === 'flex') {
        closeSaveModal();
    }
});

// Helper: Adds a white bar BELOW the image, writes text, and OPTIMIZES SIZE
async function addLabelToImage(base64Src, text, filterStr = 'none') {
    const img = await loadImage(base64Src);

    // Cap width at 1200px to slash upload times by 80%+ on mobile
    const MAX_WIDTH = 1200;
    let targetWidth = img.naturalWidth;
    let targetHeight = img.naturalHeight;

    if (targetWidth > MAX_WIDTH) {
        const ratio = MAX_WIDTH / targetWidth;
        targetWidth = MAX_WIDTH;
        targetHeight = Math.round(img.naturalHeight * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(targetWidth);
    const labelHeight = Math.round(Math.max(40, targetHeight * 0.08));
    canvas.height = Math.round(targetHeight + labelHeight);

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.filter = filterStr;
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    ctx.filter = 'none';

    ctx.fillStyle = '#333333';
    ctx.font = `bold ${Math.round(labelHeight * 0.5)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, targetHeight + (labelHeight / 2));

    // Output at 0.8 quality (cuts file size massively without visible loss)
    return canvas.toDataURL('image/jpeg', 0.8);
}

// --- IMGBB UPLOAD HELPER ---
async function uploadToImgBB(base64Str) {
    // ImgBB API requires just the raw base64 data, without the prefix
    const cleanBase64 = base64Str.includes(',') ? base64Str.split(',')[1] : base64Str;
    const formData = new FormData();
    formData.append('image', cleanBase64);

    const res = await fetch('https://api.imgbb.com/1/upload?key=d8d15f40d721c0253e0f4a0eeb98f76f', {
        method: 'POST',
        body: formData
    });

    const data = await res.json().catch(() => null);
    if (res.ok && data && data.success && data.data && data.data.url) {
        return data.data.url;
    }
    const errMsg = (data && data.error && data.error.message) || res.statusText || 'Unknown error';
    throw new Error('ImgBB upload failed: ' + errMsg);
}

// --- UPDATED SAVE LOGIC ---
async function submitToGitHub() {
    if (!beforeSrc || !afterSrc) {
        alert('Please upload both Before and After images first.');
        return;
    }

    // Flush any untagged text still sitting in tag inputs
    const diseaseInput = document.getElementById('diseaseTagInput');
    const treatmentInput = document.getElementById('treatmentTagInput');
    if (diseaseInput.value.trim()) {
        addTagForKey('disease', diseaseInput.value, document.getElementById('diseaseTagContainer'), diseaseInput);
    }
    if (treatmentInput.value.trim()) {
        addTagForKey('treatment', treatmentInput.value, document.getElementById('treatmentTagContainer'), treatmentInput);
    }

    const btn = document.getElementById('submitBtn');
    btn.textContent = 'Processing Images...';
    btn.disabled = true;

    try {
        const name = document.getElementById('patientName').value.trim() || 'Anonymous';

        // 1. Process New Tags
        const mergedDiseases = [...new Set([...globalDiseaseTags, ...selectedTags.disease])];
        const mergedTreatments = [...new Set([...globalTreatmentTags, ...selectedTags.treatment])];

        const metadata = {
            patientName: name,
            diseaseTags: [...selectedTags.disease],
            treatmentTags: [...selectedTags.treatment],
            dateSaved: new Date().toISOString()
        };

        // 2. Generate Labelled Images (optimized inside helper)
        const filterApplied = `brightness(${document.getElementById('brightnessSlider').value}%) contrast(${document.getElementById('contrastSlider').value}%)`;
        const [labeledBeforeBase64, labeledAfterBase64, beforeImgObj, afterImgObj] = await Promise.all([
            addLabelToImage(beforeSrc, 'BEFORE'),
            addLabelToImage(afterSrc, 'AFTER', filterApplied),
            loadImage(beforeSrc),
            loadImage(afterSrc)
        ]);

        // 3. Generate Combined Image (preserving aspect ratio so faces are not distorted)
        const canvas = document.createElement('canvas');
        canvas.width = 1600;
        canvas.height = 860;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 1600, 860);

        drawImageContained(ctx, beforeImgObj, 0, 0, 800, 800);
        ctx.filter = filterApplied;
        drawImageContained(ctx, afterImgObj, 800, 0, 800, 800);

        ctx.filter = 'none';
        ctx.fillStyle = '#333333';
        ctx.font = 'bold 30px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BEFORE', 400, 830);
        ctx.fillText('AFTER', 1200, 830);

        const combinedBase64 = canvas.toDataURL('image/jpeg', 0.8);

        // 4. UPLOAD TO IMGBB IN PARALLEL
        btn.textContent = 'Uploading to ImgBB...';
        const [beforeUrl, afterUrl, combinedUrl] = await Promise.all([
            uploadToImgBB(labeledBeforeBase64),
            uploadToImgBB(labeledAfterBase64),
            uploadToImgBB(combinedBase64)
        ]);

        btn.textContent = 'Saving to Database...';

        // 5. Send URLs and metadata to Vercel
        const response = await fetch('/api/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                patientName: name,
                metadataBase64: toBase64UTF8(JSON.stringify(metadata, null, 2)),
                beforeImgUrl: beforeUrl,
                afterImgUrl: afterUrl,
                combinedImgUrl: combinedUrl,
                updatedDiseasesBase64: toBase64UTF8(JSON.stringify(mergedDiseases, null, 2)),
                updatedTreatmentsBase64: toBase64UTF8(JSON.stringify(mergedTreatments, null, 2))
            })
        });

        if (response.ok) {
            alert('Successfully saved to Database!');
            closeSaveModal();
            document.getElementById('patientName').value = '';

            selectedTags.disease = [];
            selectedTags.treatment = [];
            document.getElementById('diseaseTagContainer').querySelectorAll('.tag-pill').forEach(el => el.remove());
            document.getElementById('treatmentTagContainer').querySelectorAll('.tag-pill').forEach(el => el.remove());

            globalDiseaseTags = mergedDiseases;
            globalTreatmentTags = mergedTreatments;
            populateDatalist('diseaseList', globalDiseaseTags);
            populateDatalist('treatmentList', globalTreatmentTags);

            dbLoaded = false;
            switchTab('gallery');
        } else {
            let errMsg = response.statusText;
            try {
                const errJson = await response.json();
                errMsg = errJson.error || JSON.stringify(errJson);
            } catch {
                errMsg = await response.text();
            }
            throw new Error(errMsg);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        btn.textContent = 'Commit & Save';
        btn.disabled = false;
    }
}
