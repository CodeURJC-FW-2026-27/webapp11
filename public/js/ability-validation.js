const abilityForm = document.getElementById('ability-form');

const abilityName = document.getElementById('ability-name');
const nameFeedback = document.getElementById('ability-name-error');
const defaultFeedback = nameFeedback.textContent;
const abilityStatus = document.getElementById('ability-status');
let submitting = false;

function showAbilityErrors(errors) {
    const list = document.getElementById('ability-errors');
    list.textContent = '';
    for (const error of errors) {
        const item = document.createElement('li');
        item.textContent = error;
        list.appendChild(item);
    }
    if (window.bootstrap) {
        const modal = document.getElementById('ability-error-modal');
        bootstrap.Modal.getOrCreateInstance(modal).show();
    } else {
        abilityStatus.textContent = errors.join(' ');
    }
}

abilityName.addEventListener('input', () => {
    nameFeedback.textContent = defaultFeedback;
});

const textFields = [
    abilityName,
    document.getElementById('ability-category'),
    document.getElementById('ability-description')
];
const abilityImage = document.getElementById('ability-image');

function validateText(field) {
    field.setCustomValidity(field.value.trim() ? '' : 'Este campo es obligatorio.');
}

for (const field of textFields) {
    field.addEventListener('input', () => validateText(field));
}

function validateAbilityImage() {
    const file = abilityImage.files[0];
    if (file && file.type !== 'image/png' && file.type !== 'image/jpeg') {
        abilityImage.setCustomValidity('Selecciona una imagen PNG o JPG.');
    } else {
        abilityImage.setCustomValidity('');
    }
}

// El componente de subida actualiza el archivo antes de que el evento llegue al formulario.
abilityForm.addEventListener('change', validateAbilityImage);
abilityForm.addEventListener('drop', validateAbilityImage);
abilityForm.querySelector('[data-remove-image-btn]').addEventListener('click', () => {
    abilityImage.setCustomValidity('');
});

abilityForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;
    abilityStatus.textContent = '';

    nameFeedback.textContent = defaultFeedback;
    for (const field of textFields) {
        validateText(field);
    }
    validateAbilityImage();

    if (!abilityForm.checkValidity()) {
        abilityForm.classList.add('was-validated');
        return;
    }

    const pokemonId = abilityForm.elements.pokemon_id.value;
    const name = abilityName.value.trim();
    submitting = true;
    showLoader('Comprobando movimiento...');
    try {
        const response = await fetch('/api/pokemons/' + pokemonId +
            '/abilities/exists?name=' + encodeURIComponent(name), { cache: 'no-store' });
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

    abilityForm.classList.add('was-validated');
    if (!abilityForm.checkValidity()) return;

    submitting = true;
    showLoader('Guardando movimiento...');
    try {
        const response = await fetch(abilityForm.action, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new FormData(abilityForm)
        });
        const result = await response.json();
        if (!response.ok) {
            showAbilityErrors(result.errors);
            return;
        }

        const list = document.getElementById('ability-list');
        list.insertAdjacentHTML('beforeend', result.html);
        const emptyMessage = document.getElementById('empty-abilities');
        if (emptyMessage) emptyMessage.remove();

        // Reutilizar el botón de la subida para limpiar también la vista previa.
        abilityForm.querySelector('[data-remove-image-btn]').click();
        abilityForm.reset();
        abilityForm.elements.removeImage.value = "false";
        abilityForm.classList.remove('was-validated');
        abilityStatus.textContent = 'Movimiento añadido: ' + result.ability.name;
    } catch (error) {
        showAbilityErrors(['No se pudo confirmar si se guardó el movimiento.']);
    } finally {
        submitting = false;
        hideLoader();
    }
});

abilityForm.noValidate = true;
