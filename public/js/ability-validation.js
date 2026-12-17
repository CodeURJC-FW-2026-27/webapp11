const abilityForm = document.getElementById('ability-form');

const abilityName = document.getElementById('ability-name');
const nameFeedback = document.getElementById('ability-name-error');
const defaultFeedback = nameFeedback.textContent;
let checkingName = false;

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
    if (checkingName) return;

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
    checkingName = true;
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
        checkingName = false;
        hideLoader();
    }

    abilityForm.classList.add('was-validated');
    if (abilityForm.checkValidity()) {
        abilityForm.submit();
    }
});

abilityForm.noValidate = true;
