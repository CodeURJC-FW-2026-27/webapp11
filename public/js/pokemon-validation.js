const pokemonForm = document.getElementById('pokemon-form');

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

pokemonForm.addEventListener('submit', (event) => {
    validateDescription();
    if (!pokemonForm.checkValidity()) {
        event.preventDefault();
        pokemonForm.classList.add('was-validated');
    }
});

// Mantener la validación nativa si el script no llega a cargarse.
pokemonForm.noValidate = true;
