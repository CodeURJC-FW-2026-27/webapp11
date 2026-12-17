const pokemonForm = document.getElementById('pokemon-form');

pokemonForm.addEventListener('submit', (event) => {
    if (!pokemonForm.checkValidity()) {
        event.preventDefault();
        pokemonForm.classList.add('was-validated');
        pokemonForm.querySelector(':invalid')?.focus();
    }
});

// Mantener la validación nativa si el script no llega a cargarse.
pokemonForm.noValidate = true;
