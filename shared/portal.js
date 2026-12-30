/* Swasti Clinical Portal — Versioning, Changelog, Toast & Image Export/Copy/Share Utilities */
window.SwastiPortal = (function () {
    const VERSION = 'v2.0.0';
    const RELEASE_DATE = '2026-12-30';
    const CLINIC_NAME = 'Swasti Clinical Portal';
    const DOCTOR_NAME = 'Dr. Swasti Jain · Dermatologist';

    const CHANGELOG = [
        {
            version: 'v2.0.0',
            date: '2026-12-30',
            changes: [
                'Rebranded to Swasti Clinical Portal with modern mobile-first clinical UI.',
                'Added Portal Versioning & Release Notes.',
                'Added Export as Image, Copy as Image, and mobile Share across all tools.',
                'Optimized Patient Database & Gallery for phones with live search and tag filters.',
                'Added AM / PM Skincare Routine Card Builder for instant patient handouts.',
                'Added Pre & Post-Procedure Care Card generator for peels, lasers, Botox, fillers & PRP.',
                'Added Clinical Photo Annotator with arrows, circles, numbered markers & eye privacy bar.',
                'Added Dermatology Clinical Calculators (Isotretinoin cumulative dose, Fitzpatrick, FTU).'
            ]
        },
        {
            version: 'v1.1.0',
            date: '2026-12-29',
            changes: [
                'Fixed SSRF validation, server-side tag merging, and clean patient folder slugs.',
                'Fixed tag removal state desync, XSS vulnerabilities, and Unicode Base64 encoding.',
                'Fixed combined Before/After aspect-ratio distortion and auto-lighting edge cases.'
            ]
        },
        {
            version: 'v1.0.0',
            date: '2026-03-14',
            changes: [
                'Initial Clinical Imaging Portal with Before & After comparison, lighting match, and GitHub database.'
            ]
        }
    ];

    // --- TOAST ---
    function ensureToastContainer() {
        let el = document.getElementById('portalToastContainer');
        if (!el) {
            el = document.createElement('div');
            el.id = 'portalToastContainer';
            el.className = 'portal-toast-container';
            el.setAttribute('aria-live', 'polite');
            document.body.appendChild(el);
        }
        return el;
    }

    function toast(message, type = 'info', duration = 3000) {
        const container = ensureToastContainer();
        const item = document.createElement('div');
        item.className = `portal-toast ${type}`;
        const icon = type === 'success' ? '✓' : type === 'error' ? '!' : 'ℹ';
        const iconSpan = document.createElement('span');
        iconSpan.textContent = icon;
        const msgSpan = document.createElement('span');
        msgSpan.textContent = message;
        item.appendChild(iconSpan);
        item.appendChild(msgSpan);
        container.appendChild(item);

        setTimeout(() => {
            item.style.opacity = '0';
            item.style.transition = 'opacity 0.2s';
            setTimeout(() => item.remove(), 220);
        }, duration);
    }

    // --- VERSIONING & CHANGELOG MODAL ---
    function ensureChangelogModal() {
        let modal = document.getElementById('portalChangelogModal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'portalChangelogModal';
        modal.className = 'portal-modal-backdrop';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'portalChangelogTitle');

        const box = document.createElement('div');
        box.className = 'portal-modal-box';

        const header = document.createElement('div');
        header.className = 'portal-modal-header';

        const title = document.createElement('h2');
        title.id = 'portalChangelogTitle';
        title.textContent = `${CLINIC_NAME} · ${VERSION}`;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'portal-modal-close';
        closeBtn.setAttribute('aria-label', 'Close release notes');
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', () => modal.classList.remove('open'));

        header.appendChild(title);
        header.appendChild(closeBtn);
        box.appendChild(header);

        CHANGELOG.forEach(entry => {
            const section = document.createElement('div');
            section.className = 'changelog-entry';

            const h3 = document.createElement('h3');
            h3.textContent = entry.version;
            const date = document.createElement('span');
            date.className = 'cl-date';
            date.textContent = `Released ${entry.date}`;

            const ul = document.createElement('ul');
            entry.changes.forEach(c => {
                const li = document.createElement('li');
                li.textContent = c;
                ul.appendChild(li);
            });

            section.appendChild(h3);
            section.appendChild(date);
            section.appendChild(ul);
            box.appendChild(section);
        });

        modal.appendChild(box);
        modal.addEventListener('click', e => {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && modal.classList.contains('open')) {
                modal.classList.remove('open');
            }
        });

        document.body.appendChild(modal);
        return modal;
    }

    function openChangelog() {
        ensureChangelogModal().classList.add('open');
    }

    function initVersionBadges() {
        document.querySelectorAll('[data-portal-version]').forEach(el => {
            el.textContent = VERSION;
            if (el.tagName === 'BUTTON') {
                el.addEventListener('click', openChangelog);
            }
        });
        document.querySelectorAll('[data-portal-release-date]').forEach(el => {
            el.textContent = RELEASE_DATE;
        });
    }

    // --- CANVAS EXPORT / COPY / SHARE HELPERS ---
    function canvasToBlob(canvas, mimeType = 'image/png', quality = 0.92) {
        return new Promise((resolve, reject) => {
            canvas.toBlob(blob => {
                if (blob) resolve(blob);
                else reject(new Error('Could not generate image blob'));
            }, mimeType, quality);
        });
    }

    async function exportCanvasAsImage(canvas, filename = 'swasti-clinical-export.png', mimeType = 'image/png') {
        try {
            const blob = await canvasToBlob(canvas, mimeType, 0.92);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            toast('Image exported successfully!', 'success');
        } catch (err) {
            console.error(err);
            toast('Export failed: ' + err.message, 'error');
        }
    }

    async function copyCanvasToClipboard(canvas) {
        try {
            if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
                throw new Error('Image clipboard copy is not supported on this browser. Use Export or Share instead.');
            }
            const blob = await canvasToBlob(canvas, 'image/png');
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            toast('Image copied to clipboard! Ready to paste.', 'success');
        } catch (err) {
            console.error(err);
            toast(err.message || 'Could not copy image. Try Export Image instead.', 'error', 4000);
        }
    }

    async function shareCanvasImage(canvas, filename = 'swasti-clinical-card.png', title = 'Swasti Clinical Portal') {
        try {
            const blob = await canvasToBlob(canvas, 'image/png');
            const file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title,
                    text: `${title} — ${DOCTOR_NAME}`,
                    files: [file]
                });
                toast('Shared successfully!', 'success');
            } else {
                // Fallback to download if Web Share with files is unsupported (e.g. desktop)
                await exportCanvasAsImage(canvas, filename, 'image/png');
            }
        } catch (err) {
            if (err && err.name === 'AbortError') return; // User canceled share sheet
            console.error(err);
            toast('Share failed: ' + err.message, 'error');
        }
    }

    // Helper for wrapped text on canvas
    function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = String(text || '').split(/\s+/);
        let line = '';
        let currentY = y;
        for (let i = 0; i < words.length; i++) {
            const testLine = line ? `${line} ${words[i]}` : words[i];
            if (ctx.measureText(testLine).width > maxWidth && line) {
                ctx.fillText(line, x, currentY);
                line = words[i];
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        if (line) {
            ctx.fillText(line, x, currentY);
            currentY += lineHeight;
        }
        return currentY;
    }

    function measureWrappedLines(ctx, text, maxWidth) {
        const words = String(text || '').split(/\s+/);
        let line = '';
        let lines = 0;
        for (let i = 0; i < words.length; i++) {
            const testLine = line ? `${line} ${words[i]}` : words[i];
            if (ctx.measureText(testLine).width > maxWidth && line) {
                lines += 1;
                line = words[i];
            } else {
                line = testLine;
            }
        }
        if (line) lines += 1;
        return Math.max(1, lines);
    }

    document.addEventListener('DOMContentLoaded', initVersionBadges);

    return {
        VERSION,
        RELEASE_DATE,
        CLINIC_NAME,
        DOCTOR_NAME,
        CHANGELOG,
        toast,
        openChangelog,
        canvasToBlob,
        exportCanvasAsImage,
        copyCanvasToClipboard,
        shareCanvasImage,
        drawWrappedText,
        measureWrappedLines
    };
})();
