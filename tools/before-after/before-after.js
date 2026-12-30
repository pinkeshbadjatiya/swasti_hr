// --- STATE & TABS ---
let dbLoaded = false;
let patientsList = [];
let filteredGalleryList = [];
let globalDiseaseTags = [];
let globalTreatmentTags = [];

let beforeSrc = null;
let afterSrc = null;
let activePatientMeta = null;

const selectedTags = {
    disease: [],
    treatment: []
};

let currentPage = 1;
const ITEMS_PER_PAGE = 12;

document.addEventListener('DOMContentLoaded', () => {
    fetchTags();

    const dbSearch = document.getElementById('dbSearchInput');
    if (dbSearch) {
        dbSearch.addEventListener('input', () => renderMobilePatientList(dbSearch.value));
    }

    const galSearch = document.getElementById('gallerySearchInput');
    if (galSearch) {
        galSearch.addEventListener('input', () => {
            currentPage = 1;
            renderGallery();
        });
    }
});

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
        else renderMobilePatientList(document.getElementById('dbSearchInput')?.value || '');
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
    activePatientMeta = null;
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

    document.querySelectorAll('.patient-chip-card.active').forEach(el => el.classList.remove('active'));

    document.getElementById('quickExportBar').style.display = 'none';
    document.getElementById('saveCaseBtn').style.display = 'none';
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
    const mobileList = document.getElementById('mobilePatientList');
    select.innerHTML = '<option value="">Loading...</option>';
    if (mobileList) {
        mobileList.innerHTML = '<p style="color:#64748b;font-size:0.88rem;margin:6px 0;">Loading saved cases...</p>';
    }

    try {
        const res = await fetch('/api/database');
        if (!res.ok) throw new Error('Failed to load');
        const rawList = await res.json();

        patientsList = (Array.isArray(rawList) ? rawList : []).map(p => {
            const parts = String(p.id || '').split('-');
            const parsedTs = parseInt(parts[0], 10);
            const timestamp = Number.isFinite(parsedTs) ? parsedTs : 0;
            const name = parts.slice(1).filter(Boolean).join(' ').trim() || 'Unknown';
            const dateStr = timestamp ? formatDateSafe(timestamp) : 'Unknown date';
            return {
                ...p,
                rawName: name,
                dateStr,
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
        renderMobilePatientList(document.getElementById('dbSearchInput')?.value || '');
    } catch (e) {
        console.error('Failed to load database:', e);
        patientsList = [];
        select.innerHTML = '<option value="">Error loading patients</option>';
        if (mobileList) {
            mobileList.innerHTML = '<p style="color:#dc2626;font-size:0.88rem;margin:6px 0;">Could not load patient database.</p>';
        }
    }
}

function renderMobilePatientList(query = '') {
    const container = document.getElementById('mobilePatientList');
    if (!container) return;
    container.innerHTML = '';

    const q = query.trim().toLowerCase();
    const matches = q
        ? patientsList.filter(p =>
            p.rawName.toLowerCase().includes(q) ||
            p.dateStr.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        )
        : patientsList;

    if (matches.length === 0) {
        const empty = document.createElement('p');
        empty.style.color = '#64748b';
        empty.style.fontSize = '0.88rem';
        empty.style.margin = '4px 0';
        empty.textContent = q ? `No patients matching "${query}".` : 'No patients saved yet.';
        container.appendChild(empty);
        return;
    }

    const currentSelected = document.getElementById('patientSelect').value;

    matches.forEach(p => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'patient-chip-card' + (p.id === currentSelected ? ' active' : '');
        card.dataset.patientId = p.id;

        const thumb = document.createElement('img');
        thumb.className = 'patient-chip-thumb';
        thumb.src = p.combinedUrl || p.beforeUrl.replace('before.jpg', 'combined.jpg');
        thumb.alt = p.rawName;
        thumb.loading = 'lazy';

        const info = document.createElement('div');
        info.className = 'patient-chip-info';

        const nameDiv = document.createElement('div');
        nameDiv.className = 'patient-chip-name';
        nameDiv.textContent = p.rawName.toUpperCase();

        const dateDiv = document.createElement('div');
        dateDiv.className = 'patient-chip-date';
        dateDiv.textContent = p.dateStr;

        info.appendChild(nameDiv);
        info.appendChild(dateDiv);
        card.appendChild(thumb);
        card.appendChild(info);

        card.addEventListener('click', () => {
            document.getElementById('patientSelect').value = p.id;
            loadPatient(p.id);
        });

        container.appendChild(card);
    });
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

    document.querySelectorAll('.patient-chip-card').forEach(el => {
        el.classList.toggle('active', el.dataset.patientId === folderId);
    });

    const metaBox = document.getElementById('patientMeta');
    const metaDetails = document.getElementById('metaDetails');
    metaDetails.textContent = '';

    try {
        const metaRes = await fetch(patient.metadataUrl);
        if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status}`);
        const meta = await metaRes.json();
        activePatientMeta = meta;

        const diseases = Array.isArray(meta.diseaseTags) && meta.diseaseTags.length
            ? meta.diseaseTags.join(', ')
            : 'N/A';
        const treatments = Array.isArray(meta.treatmentTags) && meta.treatmentTags.length
            ? meta.treatmentTags.join(', ')
            : 'N/A';

        appendMetaRow(metaDetails, 'Name', meta.patientName || patient.rawName);
        appendMetaRow(metaDetails, 'Concerns', diseases);
        appendMetaRow(metaDetails, 'Treatments', treatments);
        appendMetaRow(metaDetails, 'Date', formatDateSafe(meta.dateSaved));
        metaBox.style.display = 'block';
    } catch (e) {
        console.error('Failed to load patient metadata:', e);
        activePatientMeta = { patientName: patient.rawName };
        metaDetails.textContent = 'Metadata unavailable for this case.';
        metaBox.style.display = 'block';
    }

    setImages(patient.beforeUrl, patient.afterUrl);
}

function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = '';

    const q = (document.getElementById('gallerySearchInput')?.value || '').trim().toLowerCase();
    filteredGalleryList = q
        ? patientsList.filter(p => p.rawName.toLowerCase().includes(q) || p.dateStr.toLowerCase().includes(q))
        : patientsList;

    const totalPages = Math.max(1, Math.ceil(filteredGalleryList.length / ITEMS_PER_PAGE));
    currentPage = Math.max(1, Math.min(currentPage, totalPages));

    if (filteredGalleryList.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.style.color = '#64748b';
        emptyMsg.textContent = q ? `No patients matching "${q}".` : 'No patients saved yet.';
        grid.appendChild(emptyMsg);

        document.getElementById('pageIndicator').textContent = 'Page 1 of 1';
        document.getElementById('prevPage').disabled = true;
        document.getElementById('nextPage').disabled = true;
        return;
    }

    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = filteredGalleryList.slice(start, end);

    pageItems.forEach(p => {
        const combinedUrl = p.combinedUrl || p.beforeUrl.replace('before.jpg', 'combined.jpg');

        const card = document.createElement('div');
        card.className = 'gallery-card';

        const img = document.createElement('img');
        img.src = combinedUrl;
        img.alt = p.rawName;
        img.crossOrigin = 'anonymous';
        img.loading = 'lazy';
        img.addEventListener('click', () => {
            switchTab('database');
            document.getElementById('patientSelect').value = p.id;
            loadPatient(p.id);
        });

        const metaRow = document.createElement('div');
        metaRow.className = 'gallery-card-meta';

        const heading = document.createElement('h4');
        heading.textContent = p.rawName.toUpperCase();

        const dateP = document.createElement('p');
        dateP.textContent = p.dateStr;

        metaRow.appendChild(heading);
        metaRow.appendChild(dateP);

        const actions = document.createElement('div');
        actions.className = 'gallery-card-actions';

        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'btn btn-secondary';
        viewBtn.textContent = '👁️ View';
        viewBtn.addEventListener('click', () => {
            switchTab('database');
            document.getElementById('patientSelect').value = p.id;
            loadPatient(p.id);
        });

        const exportBtn = document.createElement('button');
        exportBtn.type = 'button';
        exportBtn.className = 'btn btn-primary';
        exportBtn.textContent = '⬇️ Export';
        exportBtn.addEventListener('click', () => exportDirectUrlImage(combinedUrl, `${p.rawName}-before-after.png`, 'export'));

        const shareBtn = document.createElement('button');
        shareBtn.type = 'button';
        shareBtn.className = 'btn btn-accent';
        shareBtn.textContent = '📤 Share';
        shareBtn.addEventListener('click', () => exportDirectUrlImage(combinedUrl, `${p.rawName}-before-after.png`, 'share'));

        actions.appendChild(viewBtn);
        actions.appendChild(exportBtn);
        actions.appendChild(shareBtn);

        card.appendChild(img);
        card.appendChild(metaRow);
        card.appendChild(actions);
        grid.appendChild(card);
    });

    document.getElementById('pageIndicator').textContent = `Page ${currentPage} of ${totalPages}`;
    document.getElementById('prevPage').disabled = currentPage <= 1;
    document.getElementById('nextPage').disabled = currentPage >= totalPages;
}

async function exportDirectUrlImage(url, filename, mode = 'export') {
    try {
        const img = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        if (mode === 'share') {
            await SwastiPortal.shareCanvasImage(canvas, filename, 'Before & After Comparison');
        } else {
            await SwastiPortal.exportCanvasAsImage(canvas, filename);
        }
    } catch (e) {
        SwastiPortal.toast('Could not load image for export.', 'error');
    }
}

function changePage(dir) {
    const totalPages = Math.max(1, Math.ceil(filteredGalleryList.length / ITEMS_PER_PAGE));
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

    document.getElementById('quickExportBar').style.display = 'block';
    document.getElementById('var1').style.display = 'block';
    document.getElementById('var3').style.display = 'block';

    if (isUploadTab) {
        document.getElementById('var2').style.display = 'block';
        document.getElementById('saveContainer').style.display = 'block';
        document.getElementById('saveCaseBtn').style.display = 'inline-flex';
        if (imgB2.complete && imgB2.naturalWidth > 0 && imgA2.complete && imgA2.naturalWidth > 0) {
            autoAdjustLighting();
        }
    } else {
        document.getElementById('var2').style.display = 'none';
        document.getElementById('saveContainer').style.display = 'none';
        document.getElementById('saveCaseBtn').style.display = 'none';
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

// --- BUILD BRANDED COMPARISON CANVAS FOR EXPORT / COPY / SHARE ---
async function buildComparisonCanvas(includeBranding = true) {
    if (!beforeSrc || !afterSrc) {
        throw new Error('Please load both Before and After images first.');
    }

    const [beforeImgObj, afterImgObj] = await Promise.all([
        loadImage(beforeSrc),
        loadImage(afterSrc)
    ]);

    const filterApplied = `brightness(${document.getElementById('brightnessSlider').value}%) contrast(${document.getElementById('contrastSlider').value}%)`;
    const headerH = includeBranding ? 90 : 0;
    const footerH = includeBranding ? 54 : 0;
    const labelH = 60;
    const imgH = 800;

    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = headerH + imgH + labelH + footerH;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (includeBranding) {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, headerH);
        grad.addColorStop(0, '#0f766e');
        grad.addColorStop(1, '#0284c7');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, headerH);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 32px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLINICAL BEFORE & AFTER', 44, headerH / 2);

        ctx.font = '600 24px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText('Dr. Swasti Jain · Dermatologist', canvas.width - 44, headerH / 2);
    }

    // Subtle divider background behind images
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, headerH, canvas.width, imgH);

    drawImageContained(ctx, beforeImgObj, 12, headerH + 12, 776, imgH - 24);
    ctx.filter = filterApplied;
    drawImageContained(ctx, afterImgObj, 812, headerH + 12, 776, imgH - 24);
    ctx.filter = 'none';

    // Center divider line
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(798, headerH, 4, imgH);

    // BEFORE / AFTER Labels
    const labelY = headerH + imgH + (labelH / 2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BEFORE', 400, labelY);
    ctx.fillStyle = '#0f766e';
    ctx.fillText('AFTER', 1200, labelY);

    if (includeBranding) {
        const footY = headerH + imgH + labelH;
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, footY, canvas.width, footerH);

        ctx.fillStyle = '#475569';
        ctx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const caption = activePatientMeta && activePatientMeta.treatmentTags && activePatientMeta.treatmentTags.length
            ? `Treatment: ${activePatientMeta.treatmentTags.join(', ')} · Swasti Clinical Portal`
            : 'Swasti Clinical Portal · Dr. Swasti Jain Dermatology';
        ctx.fillText(caption, canvas.width / 2, footY + footerH / 2);
    }

    return canvas;
}

async function exportComparisonImage() {
    try {
        const branded = document.getElementById('includeBrandingToggle').checked;
        const canvas = await buildComparisonCanvas(branded);
        const namePart = (activePatientMeta?.patientName || document.getElementById('patientName').value || 'patient')
            .trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'patient';
        await SwastiPortal.exportCanvasAsImage(canvas, `${namePart}-before-after.png`);
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

async function copyComparisonImage() {
    try {
        const branded = document.getElementById('includeBrandingToggle').checked;
        const canvas = await buildComparisonCanvas(branded);
        await SwastiPortal.copyCanvasToClipboard(canvas);
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

async function shareComparisonImage() {
    try {
        const branded = document.getElementById('includeBrandingToggle').checked;
        const canvas = await buildComparisonCanvas(branded);
        await SwastiPortal.shareCanvasImage(canvas, 'before-after-comparison.png', 'Clinical Before & After');
    } catch (e) {
        SwastiPortal.toast(e.message, 'error');
    }
}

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

    return canvas.toDataURL('image/jpeg', 0.8);
}

// --- IMGBB UPLOAD HELPER ---
async function uploadToImgBB(base64Str) {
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
        SwastiPortal.toast('Please upload both Before and After images first.', 'error');
        return;
    }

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

        const mergedDiseases = [...new Set([...globalDiseaseTags, ...selectedTags.disease])];
        const mergedTreatments = [...new Set([...globalTreatmentTags, ...selectedTags.treatment])];

        const metadata = {
            patientName: name,
            diseaseTags: [...selectedTags.disease],
            treatmentTags: [...selectedTags.treatment],
            dateSaved: new Date().toISOString()
        };

        const filterApplied = `brightness(${document.getElementById('brightnessSlider').value}%) contrast(${document.getElementById('contrastSlider').value}%)`;
        const [labeledBeforeBase64, labeledAfterBase64, combinedCanvas] = await Promise.all([
            addLabelToImage(beforeSrc, 'BEFORE'),
            addLabelToImage(afterSrc, 'AFTER', filterApplied),
            buildComparisonCanvas(false)
        ]);

        const combinedBase64 = combinedCanvas.toDataURL('image/jpeg', 0.8);

        btn.textContent = 'Uploading to ImgBB...';
        const [beforeUrl, afterUrl, combinedUrl] = await Promise.all([
            uploadToImgBB(labeledBeforeBase64),
            uploadToImgBB(labeledAfterBase64),
            uploadToImgBB(combinedBase64)
        ]);

        btn.textContent = 'Saving to Database...';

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
            SwastiPortal.toast('Successfully saved to Patient Database!', 'success');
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
        SwastiPortal.toast('Error: ' + error.message, 'error', 4500);
    } finally {
        btn.textContent = 'Commit & Save';
        btn.disabled = false;
    }
}
