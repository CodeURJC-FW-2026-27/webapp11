document.addEventListener('DOMContentLoaded', () => {
    const uploadContainers = document.querySelectorAll('[data-image-upload]');
    if (uploadContainers.length === 0) return;

    // Prevent browser from opening dropped files outside the dropzone
    window.addEventListener('dragover', (event) => event.preventDefault());
    window.addEventListener('drop', (event) => event.preventDefault());

    uploadContainers.forEach(setupImageUpload);
});

/**
 * Sets up image preview, removal, and drag-and-drop for an upload block.
 *
 * @param {HTMLElement} container - Root element with [data-image-upload]
 */
function setupImageUpload(container) {
    const isRequired = container.dataset.required === 'true';
    const dropzone = container.querySelector('[data-image-dropzone]');
    const fileInput = container.querySelector('[data-image-input]');
    const removeInput = container.querySelector('[data-remove-image-input]');
    const previewContainer = container.querySelector('[data-image-preview-container]');
    const previewImg = container.querySelector('[data-image-preview]');
    const promptContainer = container.querySelector('[data-image-prompt]');
    const removeBtn = container.querySelector('[data-remove-image-btn]');

    function showImagePreview(file) {
        if (!file || !file.type.startsWith('image/')) {
            return false;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            previewImg.src = event.target.result;
            previewImg.alt = file.name;
            previewContainer.classList.remove('d-none');
            promptContainer.classList.add('d-none');
        };
        reader.readAsDataURL(file);

        removeInput.value = 'false';
        return true;
    }

    function clearImagePreview() {
        fileInput.value = '';
        previewImg.src = '';
        previewContainer.classList.add('d-none');
        promptContainer.classList.remove('d-none');
        removeInput.value = 'true';
        fileInput.required = isRequired;
    }

    // Standard file selection
    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file || !showImagePreview(file)) {
            clearImagePreview();
        }
    });

    // Click anywhere on the dropzone (except Delete) to open the file picker
    dropzone.addEventListener('click', (event) => {
        if (event.target.closest('[data-remove-image-btn]')) return;
        fileInput.click();
    });

    // Remove button clears selected or existing image
    removeBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        clearImagePreview();
    });

    // Drag-and-drop highlight and file handling
    dropzone.addEventListener('dragover', (event) => {
        event.preventDefault();
        dropzone.classList.add('drag-over');
    });

    dropzone.addEventListener('dragleave', (event) => {
        if (!dropzone.contains(event.relatedTarget)) {
            dropzone.classList.remove('drag-over');
        }
    });

    dropzone.addEventListener('drop', (event) => {
        event.preventDefault();
        dropzone.classList.remove('drag-over');

        const file = event.dataTransfer.files[0];
        if (!showImagePreview(file)) return;

        // Put the dropped file into the file input so the form submits it
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInput.files = dataTransfer.files;
    });
}
