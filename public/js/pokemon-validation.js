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

// El componente de subida actualiza el archivo antes de que el evento llegue al formulario.
pokemonForm.addEventListener('change', validateImage);
pokemonForm.addEventListener('drop', validateImage);
pokemonForm.querySelector('[data-remove-image-btn]').addEventListener('click', () => {
    pokemonImage.setCustomValidity('');
});

pokemonForm.addEventListener('submit', (event) => {
    validateImage();
    validateName();
    validateNumber();
    validateDescription();
    if (!pokemonForm.checkValidity()) {
        event.preventDefault();
        pokemonForm.classList.add('was-validated');
    }
});

// Mantener la validación nativa si el script no llega a cargarse.
pokemonForm.noValidate = true;
