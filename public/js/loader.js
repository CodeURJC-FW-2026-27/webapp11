function showLoader(message) {
    const loader = document.getElementById('global-loader');
    const text = document.getElementById('global-loader-text');

    if (!loader) return;

    if (text && message) {
        text.textContent = message;
    } else if (text) {
        text.textContent = 'Procesando...';
    }

    loader.classList.remove('d-none');
}

function hideLoader() {
    const loader = document.getElementById('global-loader');
    if (loader) {
        loader.classList.add('d-none');
    }
}