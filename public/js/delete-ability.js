document.addEventListener('DOMContentLoaded', () => {
    const abilityList = document.getElementById('ability-list');
    const abilityStatus = document.getElementById('ability-status');
    const confirmModalEl = document.getElementById('delete-ability-modal');
    const confirmNameEl = document.getElementById('delete-ability-name');
    const confirmDeleteBtn = document.getElementById('confirm-delete-ability-btn');

    if (!abilityList) return;

    let pendingDeletion = null;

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
            window.bootstrap.Modal.getOrCreateInstance(modalElement).show();
        } else if (abilityStatus) {
            abilityStatus.textContent = message;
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

    /**
     * Sends the AJAX DELETE request for the confirmed movement and updates the DOM.
     */
    async function executeAbilityDeletion({ pokemonId, abilityId, card, submitButton }) {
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
    }

    // Use event delegation so dynamically added or edited movement cards also work automatically
    abilityList.addEventListener('submit', (event) => {
        const form = event.target.closest('.delete-ability-form');
        if (!form) return;

        event.preventDefault();

        const card = form.closest('[data-ability-card]');
        const abilityName = card?.querySelector('h2')?.textContent?.trim() || 'seleccionado';

        pendingDeletion = {
            pokemonId: form.dataset.pokemonId,
            abilityId: form.dataset.abilityId,
            card,
            submitButton: form.querySelector('button[type="submit"]')
        };

        if (confirmModalEl && window.bootstrap?.Modal) {
            if (confirmNameEl) {
                confirmNameEl.textContent = `"${abilityName}"`;
            }
            window.bootstrap.Modal.getOrCreateInstance(confirmModalEl).show();
        } else {
            const target = pendingDeletion;
            pendingDeletion = null;
            executeAbilityDeletion(target);
        }
    });

    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', () => {
            if (!pendingDeletion) return;

            const target = pendingDeletion;
            pendingDeletion = null;

            if (confirmModalEl && window.bootstrap?.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(confirmModalEl).hide();
            }

            executeAbilityDeletion(target);
        });
    }

    if (confirmModalEl) {
        confirmModalEl.addEventListener('hidden.bs.modal', () => {
            pendingDeletion = null;
        });
    }
});
