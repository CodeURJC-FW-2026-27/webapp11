document.addEventListener('DOMContentLoaded', () => {
    const confirmDeleteBtn = document.getElementById('confirm-delete-pokemon-btn');
    const confirmModalEl = document.getElementById('delete-pokemon-modal');
    const errorModalEl = document.getElementById('delete-pokemon-error-modal');
    const errorList = document.getElementById('delete-pokemon-errors');

    if (!confirmDeleteBtn || !confirmModalEl || !errorModalEl || !errorList) return;

    const confirmModal = bootstrap.Modal.getOrCreateInstance(confirmModalEl);
    const errorModal = bootstrap.Modal.getOrCreateInstance(errorModalEl);

    function showDeleteErrors(errors) {
        errorList.textContent = '';
        for (const error of errors) {
            const item = document.createElement('li');
            item.textContent = error;
            errorList.appendChild(item);
        }
        errorModal.show();
    }

    async function deletePokemon() {
        confirmModal.hide();
        showLoader('Eliminando Pokémon...');

        try {
            const response = await fetch(confirmDeleteBtn.dataset.deleteUrl, {
                method: 'POST',
                headers: { Accept: 'application/json' }
            });
            const result = await response.json().catch(() => null);

            if (!response.ok) {
                showDeleteErrors(result?.errors || ['No se pudo eliminar el Pokémon.']);
                return;
            }

            window.location.href = '/';
        } catch (error) {
            showDeleteErrors(['No se pudo conectar con el servidor para eliminar el Pokémon.']);
        } finally {
            hideLoader();
        }
    }

    confirmDeleteBtn.addEventListener('click', deletePokemon);
});
