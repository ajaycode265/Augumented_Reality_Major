/* ═══════════════════════════════════════════════════════════════
   RentAR — Page Transitions, Scroll Reveal & Active Nav
   ═══════════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    /* ── Progress bar ────────────────────────────────────────────── */
    function createProgressBar() {
        const bar = document.createElement('div');
        bar.id = 'page-progress';
        document.body.prepend(bar);
        // Simulate loading to 80%
        requestAnimationFrame(() => { bar.style.width = '80%'; });
        return bar;
    }

    const progressBar = createProgressBar();

    window.addEventListener('load', () => {
        progressBar.classList.add('done');
        setTimeout(() => progressBar.remove(), 400);
    });

    /* ── Active nav detection ────────────────────────────────────── */
    function setActiveNav() {
        const path = window.location.pathname;
        const file = path.split('/').pop() || 'index.html';

        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            const href = (link.getAttribute('href') || '').split('#')[0];
            const linkFile = href.split('/').pop() || 'index.html';

            if (linkFile === file) {
                link.classList.add('active');
            } else if (file === '' && (linkFile === 'index.html' || linkFile === '')) {
                link.classList.add('active');
            }
        });
    }

    /* ── Page exit transition on link click ──────────────────────── */
    function initTransitionLinks() {
        document.addEventListener('click', function (e) {
            const link = e.target.closest('a[href]');
            if (!link) return;

            const href = link.getAttribute('href') || '';

            // Skip: external, hash-only, mailto, tel, javascript, target=_blank
            if (
                href.startsWith('http') ||
                href.startsWith('//') ||
                href.startsWith('#') ||
                href.startsWith('mailto') ||
                href.startsWith('tel') ||
                href.startsWith('javascript') ||
                link.target === '_blank' ||
                e.ctrlKey || e.metaKey || e.shiftKey
            ) return;

            e.preventDefault();
            const dest = href;

            document.body.classList.add('page-exiting');
            setTimeout(() => {
                window.location.href = dest;
            }, 300);
        });
    }

    /* ── Scroll-reveal via Intersection Observer ─────────────────── */
    function initScrollReveal() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -40px 0px',
        });

        document.querySelectorAll('.reveal').forEach(el => {
            observer.observe(el);
        });

        // Also observe stagger containers so children inherit
        document.querySelectorAll('.reveal-stagger').forEach(container => {
            const containerObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.querySelectorAll('.reveal').forEach(child => {
                            child.classList.add('visible');
                        });
                        containerObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.05 });
            containerObserver.observe(container);
        });
    }

    /* ── Navbar shrink on scroll ─────────────────────────────────── */
    function initNavbarScroll() {
        const navbar = document.querySelector('.navbar');
        if (!navbar) return;

        let lastScroll = 0;
        window.addEventListener('scroll', () => {
            const current = window.scrollY;
            if (current > 80) {
                navbar.style.boxShadow = '0 4px 24px rgba(26,43,109,0.12)';
                navbar.style.backdropFilter = 'blur(16px)';
            } else {
                navbar.style.boxShadow = '';
                navbar.style.backdropFilter = '';
            }
            lastScroll = current;
        }, { passive: true });
    }

    /* ── Toast helper (exported to window) ──────────────────────── */
    window.showToast = function (message, type = 'success', duration = 4500) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <div>
                <div style="font-weight:700;margin-bottom:0.1rem">${
                    type === 'success' ? 'Message Sent!' : 'Something went wrong'
                }</div>
                <div style="font-weight:400;font-size:0.85rem;opacity:0.85">${message}</div>
            </div>
            <button class="toast-close" onclick="this.closest('.toast').remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'toastOut 0.4s ease forwards';
            setTimeout(() => toast.remove(), 400);
        }, duration);
    };

    /* ── Init ────────────────────────────────────────────────────── */
    document.addEventListener('DOMContentLoaded', () => {
        setActiveNav();
        initTransitionLinks();
        initScrollReveal();
        initNavbarScroll();
    });

})();
