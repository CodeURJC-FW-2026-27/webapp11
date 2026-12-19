const pokemonForm = document.getElementById('pokemon-form');

const pokemonName = document.getElementById('pokemon-name');
const pokedexNumber = document.getElementById('pokedex-number');
const nameError = document.getElementById('name-error');
const numberError = document.getElementById('number-error');
const defaultNameError = nameError.textContent;
const defaultNumberError = numberError.textContent;

function clearDuplicateErrors() {
    pokemonName.setCustomValidity('');
    nameError.textContent = defaultNameError;
    pokedexNumber.setCustomValidity('');
    numberError.textContent = defaultNumberError;
}

pokemonName.addEventListener('input', () => {
    pokemonName.setCustomValidity('');
    nameError.textContent = defaultNameError;
});

pokedexNumber.addEventListener('input', () => {
    pokedexNumber.setCustomValidity('');
    numberError.textContent = defaultNumberError;
});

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

    clearDuplicateErrors();
    validateImage();
    validateDescription();

    if (!pokemonForm.checkValidity()) {
        pokemonForm.classList.add('was-validated');
        return;
    }

    const name = pokemonName.value.trim();
    const numberValue = pokedexNumber.value.trim();
    const excludeNumber = pokemonForm.dataset.pokemonId;

    const params = new URLSearchParams({
        name,
        pokedexNumber: numberValue
    });
    if (excludeNumber) {
        params.set('excludeNumber', excludeNumber);
    }

    submitting = true;
    showLoader('Comprobando Pokémon...');

    try {
        const response = await fetch(`/api/pokemons/exists?${params.toString()}`, {
            cache: 'no-store'
        });
        if (!response.ok) throw new Error();

        const result = await response.json();
        if (pokemonName.value.trim() !== name || pokedexNumber.value.trim() !== numberValue) {
            return;
        }

        if (result.nameExists) {
            const msg = 'Ya existe un Pokémon con ese nombre.';
            nameError.textContent = msg;
            pokemonName.setCustomValidity(msg);
        }

        if (result.numberExists) {
            const msg = 'Ya existe un Pokémon con ese número de Pokédex.';
            numberError.textContent = msg;
            pokedexNumber.setCustomValidity(msg);
        }
    } catch (error) {
        if (pokemonName.value.trim() !== name || pokedexNumber.value.trim() !== numberValue) {
            return;
        }
        const msg = 'No se pudo comprobar si el Pokémon ya existe. Vuelve a intentarlo.';
        nameError.textContent = msg;
        pokemonName.setCustomValidity(msg);
    } finally {
        hideLoader();
        submitting = false;
    }

    pokemonForm.classList.add('was-validated');
    if (!pokemonForm.checkValidity()) return;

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
