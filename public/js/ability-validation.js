const abilityStatus = document.getElementById('ability-status');
const abilityList = document.getElementById('ability-list');

/**
 * Displays movement errors in the shared Bootstrap error modal.
 *
 * @param {string|string[]} errors - Error message or list of messages
 * @param {string} [title='Error al guardar el movimiento'] - Modal heading text
 */
function showAbilityErrors(errors, title = 'Error al guardar el movimiento') {
    const modal = document.getElementById('ability-error-modal');
    const titleElement = document.getElementById('ability-error-title');
    const list = document.getElementById('ability-errors');
    const errorList = Array.isArray(errors) ? errors : [errors];

    if (titleElement) {
        titleElement.textContent = title;
    }
    if (list) {
        list.textContent = '';
        for (const error of errorList) {
            const item = document.createElement('li');
            item.textContent = error;
            list.appendChild(item);
        }
    }
    if (modal && window.bootstrap?.Modal) {
        bootstrap.Modal.getOrCreateInstance(modal).show();
    } else if (abilityStatus) {
        abilityStatus.textContent = errorList.join(' ');
    }
}

function validateText(field) {
    field.setCustomValidity(field.value.trim() ? '' : 'Este campo es obligatorio.');
}

function validateAbilityImage(imageInput) {
    const file = imageInput.files[0];
    if (file && file.type !== 'image/png' && file.type !== 'image/jpeg') {
        imageInput.setCustomValidity('Selecciona una imagen PNG o JPG.');
    } else {
        imageInput.setCustomValidity('');
    }
}

/**
 * Attaches shared Bootstrap validation and AJAX submission to a move form (create or inline edit).
 *
 * @param {HTMLFormElement} form - Target ability form element
 * @param {{card: HTMLElement, originalHtml: string}|null} [editContext] - Context when editing inline
 */
function setupAbilityForm(form, editContext = null) {
    const abilityName = form.elements.name;
    const nameFeedback = form.querySelector('[data-ability-name-error]');
    const defaultFeedback = nameFeedback.textContent;
    const textFields = [abilityName, form.elements.category, form.elements.description];
    const abilityImage = form.elements.image;
    let submitting = false;

    abilityName.addEventListener('input', () => {
        nameFeedback.textContent = defaultFeedback;
    });

    for (const field of textFields) {
        field.addEventListener('input', () => validateText(field));
    }

    // The upload component updates the file input before the event bubbles to the form.
    form.addEventListener('change', () => validateAbilityImage(abilityImage));
    form.addEventListener('drop', () => validateAbilityImage(abilityImage));
    form.querySelector('[data-remove-image-btn]').addEventListener('click', () => {
        abilityImage.setCustomValidity('');
    });

    if (editContext) {
        form.querySelector('[data-cancel-edit]').addEventListener('click', () => {
            editContext.card.innerHTML = editContext.originalHtml;
        });
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (submitting) return;
        abilityStatus.textContent = '';

        nameFeedback.textContent = defaultFeedback;
        for (const field of textFields) {
            validateText(field);
        }
        validateAbilityImage(abilityImage);

        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const pokemonId = form.dataset.pokemonId;
        const abilityId = form.dataset.abilityId;
        const name = abilityName.value.trim();
        let existsUrl = '/api/pokemons/' + pokemonId +
            '/abilities/exists?name=' + encodeURIComponent(name);
        if (abilityId) {
            existsUrl += '&excludeId=' + encodeURIComponent(abilityId);
        }

        submitting = true;
        showLoader('Comprobando movimiento...');
        try {
            const response = await fetch(existsUrl, { cache: 'no-store' });
            if (!response.ok) throw new Error();
            const result = await response.json();
            if (abilityName.value.trim() !== name) return;

            if (result.exists) {
                nameFeedback.textContent = 'Este Pokémon ya tiene un movimiento con ese nombre.';
                abilityName.setCustomValidity(nameFeedback.textContent);
            }
        } catch (error) {
            if (abilityName.value.trim() !== name) return;
            nameFeedback.textContent = 'No se pudo comprobar el nombre. Vuelve a intentarlo.';
            abilityName.setCustomValidity(nameFeedback.textContent);
        } finally {
            hideLoader();
            submitting = false;
        }

        form.classList.add('was-validated');
        if (!form.checkValidity()) return;

        submitting = true;
        showLoader('Guardando movimiento...');
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: new FormData(form)
            });
            const result = await response.json().catch(() => null);
            if (!response.ok) {
                hideLoader();
                submitting = false;
                showAbilityErrors(result?.errors || [`Error del servidor (HTTP ${response.status}).`]);
                return;
            }

            if (!result?.html || !result?.ability) {
                throw new Error('Invalid server response.');
            }

            // Keep the spinner visible for 1000ms before hiding it and updating the DOM
            setTimeout(() => {
                hideLoader();
                if (editContext) {
                    editContext.card.outerHTML = result.html;
                    if (abilityStatus) {
                        abilityStatus.textContent = 'Movimiento actualizado: ' + result.ability.name;
                    }
                } else {
                    abilityList.insertAdjacentHTML('beforeend', result.html);
                    const emptyMessage = document.getElementById('empty-abilities');
                    if (emptyMessage) emptyMessage.remove();

                    // Reuse the upload remove button to also clear the image preview.
                    form.querySelector('[data-remove-image-btn]')?.click();
                    form.reset();
                    form.elements.removeImage.value = 'false';
                    form.classList.remove('was-validated');
                    if (abilityStatus) {
                        abilityStatus.textContent = 'Movimiento añadido: ' + result.ability.name;
                    }
                }
                submitting = false;
            }, 1000);
        } catch (error) {
            hideLoader();
            submitting = false;
            showAbilityErrors(['No se pudo confirmar si se guardó el movimiento.']);
        }
    });

    form.noValidate = true;
}

const createAbilityForm = document.getElementById('ability-form');
if (createAbilityForm) {
    setupAbilityForm(createAbilityForm);
}

if (abilityList) {
    abilityList.addEventListener('click', async (event) => {
        const editBtn = event.target.closest('[data-edit-ability-url]');
        if (!editBtn) return;

        const card = editBtn.closest('[data-ability-card]');
        if (!card || card.dataset.loading === 'true') return;

        card.dataset.loading = 'true';
        showLoader('Cargando formulario...');
        try {
            const response = await fetch(editBtn.dataset.editAbilityUrl, {
                headers: { Accept: 'application/json' },
                cache: 'no-store'
            });
            if (!response.ok) {
                const result = await response.json().catch(() => null);
                showAbilityErrors(result?.errors || ['No se pudo cargar el formulario de edición.']);
                return;
            }

            const formHtml = await response.text();
            const originalHtml = card.innerHTML;
            card.innerHTML = formHtml;

            const uploadContainer = card.querySelector('[data-image-upload]');
            if (uploadContainer) {
                setupImageUpload(uploadContainer);
            }

            const editForm = card.querySelector('form');
            if (editForm) {
                setupAbilityForm(editForm, { card, originalHtml });
            }
        } catch (error) {
            showAbilityErrors(['No se pudo cargar el formulario de edición.']);
        } finally {
            delete card.dataset.loading;
            hideLoader();
        }
    });
}
