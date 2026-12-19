const pokemonForm = document.getElementById('pokemon-form');

const pokemonName = document.getElementById('pokemon-name');
const pokedexNumber = document.getElementById('pokedex-number');
const nameError = document.getElementById('name-error');
const numberError = document.getElementById('number-error');
const defaultNameError = nameError.textContent;
const defaultNumberError = numberError.textContent;

const existingNames = new Set();
const existingNumbers = new Set();

for (const field of document.getElementsByClassName('existing-name')) {
    existingNames.add(field.value.toLowerCase());
}
for (const field of document.getElementsByClassName('existing-number')) {
    existingNumbers.add(Number(field.value));
}

function validateName() {
    const duplicate = existingNames.has(pokemonName.value.trim().toLowerCase());
    const message = 'Ya existe un Pokémon con ese nombre.';
    pokemonName.setCustomValidity(duplicate ? message : '');
    nameError.textContent = duplicate ? message : defaultNameError;
}

function validateNumber() {
    const duplicate = existingNumbers.has(Number(pokedexNumber.value));
    const message = 'Ya existe un Pokémon con ese número de Pokédex.';
    pokedexNumber.setCustomValidity(duplicate ? message : '');
    numberError.textContent = duplicate ? message : defaultNumberError;
}

pokemonName.addEventListener('input', validateName);
pokedexNumber.addEventListener('input', validateNumber);

const description = document.getElementById('pokemon-description');

function validateDescription() {
    const length = description.value.trim().length;
    if (length < 10 || length > 500) {
        description.setCustomValidity('La descripción debe tener entre 10 y 500 caracteres.');
    } else {
        description.setCustomValidity('');
    }
}

description.addEventListener('input', validateDescription);

const pokemonImage = document.getElementById('pokemon-image');

function validateImage() {
    const file = pokemonImage.files[0];
    if (file && file.type !== 'image/png' && file.type !== 'image/jpeg') {
        pokemonImage.setCustomValidity('Selecciona una imagen PNG o JPG.');
    } else {
        pokemonImage.setCustomValidity('');
    }
}

// The upload component updates the file input before the event bubbles to the form.
pokemonForm.addEventListener('change', validateImage);
pokemonForm.addEventListener('drop', validateImage);
pokemonForm.querySelector('[data-remove-image-btn]')?.addEventListener('click', () => {
    pokemonImage.setCustomValidity('');
});

let submitting = false;

/**
 * Displays server validation or request errors in the closable Bootstrap modal.
 */
function showPokemonErrors(errors) {
    const errorList = document.getElementById('pokemon-errors');
    const modalElement = document.getElementById('pokemon-error-modal');

    if (errorList) {
        errorList.textContent = '';
        for (const error of errors) {
            const item = document.createElement('li');
            item.textContent = error;
            errorList.appendChild(item);
        }
    }

    if (modalElement && window.bootstrap?.Modal) {
        window.bootstrap.Modal.getOrCreateInstance(modalElement).show();
    } else {
        alert(errors.join('\n'));
    }
}

pokemonForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    validateImage();
    validateName();
    validateNumber();
    validateDescription();

    if (!pokemonForm.checkValidity()) {
        pokemonForm.classList.add('was-validated');
        return;
    }

    submitting = true;
    showLoader('Guardando Pokémon...');

    try {
        const response = await fetch(pokemonForm.action, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new FormData(pokemonForm)
        });

        const result = await response.json().catch(() => null);

        if (!response.ok) {
            hideLoader();
            submitting = false;
            showPokemonErrors(result?.errors || [`Error del servidor (HTTP ${response.status}).`]);
            return;
        }

        if (!result?.redirectUrl) {
            throw new Error('Respuesta inválida del servidor.');
        }

        // Keep the spinner visible for 1000ms before redirecting to the Pokémon detail page
        setTimeout(() => {
            hideLoader();
            window.location.href = result.redirectUrl;
        }, 1000);
    } catch (error) {
        console.error('Error saving Pokemon:', error);
        hideLoader();
        submitting = false;
        showPokemonErrors(['No se pudo conectar con el servidor para guardar el Pokémon.']);
    }
});

// Keep native browser validation active if this script fails to load.
pokemonForm.noValidate = true;
