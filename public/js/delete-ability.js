document.addEventListener('DOMContentLoaded', () => {
    const abilityList = document.getElementById('ability-list');
    const abilityStatus = document.getElementById('ability-status');
    if (!abilityList) return;

    /**
     * Displays the Bootstrap error modal with the provided error message.
     */
    function showErrorModal(message) {
        const modalElement = document.getElementById('abilityErrorModal');
        const messageElement = document.getElementById('abilityErrorModalMessage');

        if (messageElement) {
            messageElement.textContent = message;
        }

        if (modalElement && window.bootstrap?.Modal) {
            const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement);
            modal.show();
        } else {
            alert(message);
        }
    }

    /**
     * Inserts the empty-state card when the last remaining movement is deleted.
     */
    function showEmptyStateIfNeeded() {
        const remainingCards = abilityList.querySelectorAll('[data-ability-card]');
        if (remainingCards.length === 0 && !document.getElementById('empty-abilities')) {
            const emptyCard = document.createElement('div');
            emptyCard.id = 'empty-abilities';
            emptyCard.className = 'wb-traffic-inner notika-shadow move-details-card';
            emptyCard.innerHTML = '<p class="mb-0 fw-bold text-dark">Este Pokémon no tiene movimientos registrados.</p>';
            abilityList.appendChild(emptyCard);
        }
    }

    // Use event delegation so dynamically added or edited movement cards also work automatically
    abilityList.addEventListener('submit', async (event) => {
        const form = event.target.closest('.delete-ability-form');
        if (!form) return;

        event.preventDefault();

        if (!confirm('¿Estás seguro de que deseas eliminar este movimiento?')) {
            return;
        }

        const pokemonId = form.dataset.pokemonId;
        const abilityId = form.dataset.abilityId;
        const card = form.closest('[data-ability-card]');
        const submitButton = form.querySelector('button[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
        }
        if (abilityStatus) {
            abilityStatus.textContent = '';
        }

        showLoader('Eliminando movimiento...');

        try {
            const response = await fetch(
                `/api/pokemon/${encodeURIComponent(pokemonId)}/ability/${encodeURIComponent(abilityId)}`,
                { method: 'DELETE' }
            );

            let data = null;
            try {
                data = await response.json();
            } catch {
                data = null;
            }

            if (!response.ok) {
                throw new Error(data?.error || `Error del servidor (HTTP ${response.status}).`);
            }

            // Keep the spinner visible for 1000ms before updating the DOM
            setTimeout(() => {
                hideLoader();
                if (card) {
                    card.remove();
                }
                showEmptyStateIfNeeded();
                if (abilityStatus) {
                    abilityStatus.textContent = data?.message || 'Movimiento eliminado correctamente.';
                }
            }, 1000);
        } catch (error) {
            console.error('Error deleting ability:', error);
            hideLoader();
            if (submitButton) {
                submitButton.disabled = false;
            }
            showErrorModal(error.message || 'No se pudo conectar con el servidor para eliminar el movimiento.');
        }
    });
});
