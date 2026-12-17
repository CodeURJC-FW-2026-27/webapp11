const abilityForm = document.getElementById('ability-form');

const textFields = [
    document.getElementById('ability-name'),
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

abilityForm.addEventListener('submit', (event) => {
    for (const field of textFields) {
        validateText(field);
    }
    validateAbilityImage();

    if (!abilityForm.checkValidity()) {
        event.preventDefault();
        abilityForm.classList.add('was-validated');
    }
});

abilityForm.noValidate = true;
