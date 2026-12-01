(function () {
    'use strict';

    const measurementId = 'G-298WY4DDKX';
    const storageKey = 'fetonte_analytics_consent';

    function loadAnalytics() {
        if (window.fetonteAnalyticsLoaded) return;
        window.fetonteAnalyticsLoaded = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
        });
        window.gtag('config', measurementId, {
            anonymize_ip: true,
            allow_google_signals: false,
            allow_ad_personalization_signals: false
        });

        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
        document.head.appendChild(script);
    }

    function saveChoice(value) {
        try { localStorage.setItem(storageKey, value); } catch (error) { /* scelta valida per la sessione */ }
    }

    function closeBanner() {
        const banner = document.getElementById('cookie-consent');
        if (banner) banner.remove();
    }

    function showPreferencesControl() {
        const settings = document.getElementById('cookie-settings');
        if (settings) {
            if (document.getElementById('cookie-preferences')) return;
            const button = document.createElement('button');
            button.id = 'cookie-preferences';
            button.type = 'button';
            button.textContent = 'Modifica preferenze cookie';
            button.addEventListener('click', showBanner);
            settings.appendChild(button);
            return;
        }

        // A normal link at the end of the document, never a floating overlay.
        if (document.querySelector('a[href="/privacy-cookie.html"]:not(#cookie-consent a), a[href="../privacy-cookie.html"], a[href="privacy-cookie.html"]')) return;
        const line = document.createElement('p');
        line.className = 'cookie-policy-link';
        const link = document.createElement('a');
        link.href = '/privacy-cookie.html';
        link.textContent = 'Privacy e preferenze cookie';
        line.appendChild(link);
        const footer = document.querySelector('footer');
        (footer || document.body).appendChild(line);
    }

    function choose(value) {
        saveChoice(value);
        if (value === 'granted') {
            window['ga-disable-' + measurementId] = false;
            if (window.fetonteAnalyticsLoaded && window.gtag) {
                window.gtag('consent', 'update', { analytics_storage: 'granted' });
            } else {
                loadAnalytics();
            }
        } else {
            window['ga-disable-' + measurementId] = true;
            if (window.fetonteAnalyticsLoaded && window.gtag) {
                window.gtag('consent', 'update', { analytics_storage: 'denied' });
            }
        }
        closeBanner();
        showPreferencesControl();
    }

    function showBanner() {
        if (document.getElementById('cookie-consent')) return;
        const banner = document.createElement('aside');
        banner.id = 'cookie-consent';
        banner.setAttribute('role', 'dialog');
        banner.setAttribute('aria-modal', 'true');
        banner.setAttribute('aria-labelledby', 'cookie-consent-title');
        banner.innerHTML =
            '<div><strong id="cookie-consent-title">Misurazione facoltativa delle visite</strong>' +
            '<p>Fetonte.it usa Google Analytics soltanto se lo autorizzi. Il rifiuto non limita il sito. ' +
            '<a href="/privacy-cookie.html">Informativa privacy e cookie</a>.</p></div>' +
            '<div class="cookie-actions"><button type="button" data-choice="denied">Rifiuta</button>' +
            '<button type="button" class="cookie-accept" data-choice="granted">Accetta</button></div>';
        banner.querySelectorAll('[data-choice]').forEach(function (button) {
            button.addEventListener('click', function () { choose(button.dataset.choice); });
        });
        document.body.appendChild(banner);
        banner.querySelector('[data-choice="denied"]').focus();
    }

    function initialise() {
        let choice = null;
        try { choice = localStorage.getItem(storageKey); } catch (error) { /* storage non disponibile */ }
        showPreferencesControl();
        if (choice === 'granted') {
            loadAnalytics();
        } else if (choice === 'denied') {
            window['ga-disable-' + measurementId] = true;
        } else {
            showBanner();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialise);
    } else {
        initialise();
    }
}());
