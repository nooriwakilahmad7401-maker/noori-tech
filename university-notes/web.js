(() => {
    const install = document.getElementById('web-install');
    const standalone = matchMedia('(display-mode: standalone)');
    const backup = document.getElementById('backup-desc');
    const backupWarning = document.getElementById('backup-replace-warning');

    function localizeInstall() {
        install.hidden = standalone.matches || navigator.standalone === true;
        document.getElementById('web-install-summary').textContent = uiText(
            'پر آیفون یې نصب کړئ', 'در آیفون نصب کنید', 'Install on iPhone'
        );
        document.getElementById('web-install-steps').textContent = uiText(
            'په سفاري کې د شریکولو تڼۍ ووهئ، «Add to Home Screen» وټاکئ او «Add» ووهئ. که «Open as Web App» ښکاري، فعال یې کړئ.',
            'در سفاری دکمۀ اشتراک‌گذاری را بزنید، «Add to Home Screen» را انتخاب کنید و «Add» را بزنید. اگر «Open as Web App» نمایش داده شد، آن را فعال کنید.',
            'In Safari, tap Share, choose Add to Home Screen, enable Open as Web App if shown, then tap Add.'
        );
    }

    const updateSettings = renderSettings;
    renderSettings = function () {
        updateSettings();
        backup.textContent = uiText(
            'خپل نوټونه، مضمونونه، حاضري او مهالوېش په یوه بیک‌اپ فایل کې خوندي کړئ. فایل په خپل خوندي ځای کې وساتئ.',
            'یادداشت‌ها، مضمون‌ها، حاضری و تقسیم اوقات را در یک فایل پشتیبان ذخیره کنید. فایل را در جای امن نگه دارید.',
            'Save your notes, subjects, attendance and timetables to a backup file. Keep the file somewhere safe.'
        );
        backupWarning.textContent = uiText(
            'بېرته راوستل اوسني معلومات بدلوي. لومړی خپل اوسني معلومات خوندي کړئ.',
            'بازیابی جایگزین اطلاعات فعلی می‌شود. ابتدا یک پشتیبان از اطلاعات فعلی بگیرید.',
            'Restoring replaces your current data. Save a backup of your current data first.'
        );
    };

    const updatePrivacy = renderPrivacy;
    renderPrivacy = function () {
        updatePrivacy();
        document.getElementById('privacy-policy-content').textContent = uiText(
            'ستاسو نوټونه او د زده‌کړې معلومات په همدې براوزر یا نصب شوې وېب‌نسخه کې خوندي کېږي. اپ یې په اتومات ډول سرور ته نه لېږي. د براوزر د معلوماتو له پاکولو مخکې بیک‌اپ وساتئ.',
            'یادداشت‌ها و اطلاعات درسی در همین مرورگر یا نسخۀ وب نصب‌شده ذخیره می‌شوند. برنامه آن‌ها را خودکار به سرور نمی‌فرستد. پیش از پاک کردن اطلاعات مرورگر، پشتیبان بگیرید.',
            'Notes and study data are stored in this browser or the installed web app. The app does not upload them to a server automatically. Save a backup before clearing browser data.'
        );
    };

    new MutationObserver(localizeInstall).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    standalone.addEventListener?.('change', localizeInstall);
    localizeInstall();
    renderSettings();
    renderPrivacy();

    if (window.isSecureContext && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(error => {
            console.warn('Could not enable offline access', error);
        });
    }
})();
