const abilityForm = document.getElementById('ability-form');

abilityForm.addEventListener('submit', (event) => {
    if (!abilityForm.checkValidity()) {
        event.preventDefault();
        abilityForm.classList.add('was-validated');
    }
});

abilityForm.noValidate = true;
