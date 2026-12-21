const pokemonForm = document.getElementById('pokemon-form');

if (pokemonForm) {
    const pokemonName = document.getElementById('pokemon-name');
    const pokedexNumber = document.getElementById('pokedex-number');
    const nameError = document.getElementById('name-error');
    const numberError = document.getElementById('number-error');
    const defaultNameError = nameError.textContent;
    const defaultNumberError = numberError.textContent;
    const description = document.getElementById('pokemon-description');
    const pokemonImage = document.getElementById('pokemon-image');
    const imageError = pokemonForm.querySelector('[data-image-error]');
    const defaultImageError = imageError.textContent;

    let submitting = false;

    /**
     * Applies or clears Bootstrap field-level validation state and message.
     */
    function setFieldState(input, feedbackEl, defaultMsg, errorMsg) {
        if (errorMsg) {
            input.setCustomValidity(errorMsg);
            feedbackEl.textContent = errorMsg;
            input.classList.add('is-invalid');
            input.classList.remove('is-valid');
        } else {
            input.setCustomValidity('');
            feedbackEl.textContent = defaultMsg;
            input.classList.remove('is-invalid');
            input.classList.add('is-valid');
        }
    }

    /**
     * Clears transient validation classes while an async check is pending.
     */
    function resetFieldState(input, feedbackEl, defaultMsg) {
        input.setCustomValidity('');
        feedbackEl.textContent = defaultMsg;
        input.classList.remove('is-invalid', 'is-valid');
    }

    /**
     * Validates Pokémon name format locally (non-empty and starts with uppercase).
     */
    function validateNameFormat() {
        const trimmed = pokemonName.value.trim();
        if (!trimmed) {
            setFieldState(pokemonName, nameError, defaultNameError, 'El nombre del Pokémon es obligatorio.');
            return false;
        }
        if (!/^[A-ZÁÉÍÓÚÑ]/.test(trimmed)) {
            setFieldState(pokemonName, nameError, defaultNameError, 'El nombre del Pokémon debe comenzar por mayúscula.');
            return false;
        }
        resetFieldState(pokemonName, nameError, defaultNameError);
        return true;
    }

    /**
     * Validates Pokédex number locally (positive integer).
     */
    function validateNumberFormat() {
        const raw = pokedexNumber.value.trim();
        const num = Number(raw);
        if (!raw || !Number.isInteger(num) || num <= 0) {
            setFieldState(pokedexNumber, numberError, defaultNumberError, defaultNumberError);
            return false;
        }
        resetFieldState(pokedexNumber, numberError, defaultNumberError);
        return true;
    }

    function validateDescription() {
        const length = description.value.trim().length;
        if (length < 10 || length > 500) {
            description.setCustomValidity('La descripción debe tener entre 10 y 500 caracteres.');
        } else {
            description.setCustomValidity('');
        }
    }

    function validateImage() {
        const file = pokemonImage.files[0];
        const error = file && file.type !== 'image/png' && file.type !== 'image/jpeg'
            ? 'Selecciona una imagen PNG o JPG.'
            : pokemonImage.required && !file
                ? 'La imagen es obligatoria. Selecciona una imagen PNG o JPG.'
                : '';

        pokemonImage.setCustomValidity(error);
        imageError.textContent = error || defaultImageError;
        imageError.classList.toggle('d-block', Boolean(error));
    }

    /**
     * Queries the server endpoint to check for duplicate name and/or Pokédex number.
     */
    async function fetchPokemonDuplicates(queryParams) {
        const params = new URLSearchParams(queryParams);
        if (pokemonForm.dataset.pokemonId) {
            params.set('excludeNumber', pokemonForm.dataset.pokemonId);
        }
        const response = await fetch(`/api/pokemons/exists?${params.toString()}`, {
            cache: 'no-store'
        });
        if (!response.ok) throw new Error();
        return response.json();
    }

    /**
     * Wires immediate format validation and debounced AJAX duplicate checks to an input.
     */
    function attachLiveDuplicateCheck({ input, feedbackEl, defaultMsg, formatValidator, queryKey, resultKey, duplicateMsg }) {
        let debounceTimer = null;

        input.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            if (!formatValidator()) return;

            const checkedValue = input.value.trim();
            debounceTimer = setTimeout(async () => {
                try {
                    const result = await fetchPokemonDuplicates({ [queryKey]: checkedValue });
                    if (input.value.trim() !== checkedValue) return;

                    setFieldState(input, feedbackEl, defaultMsg, result[resultKey] ? duplicateMsg : '');
                } catch {
                    // Silent during live typing; submit check handles connectivity errors explicitly
                }
            }, 300);
        });

        return () => clearTimeout(debounceTimer);
    }

    const cancelNameCheck = attachLiveDuplicateCheck({
        input: pokemonName,
        feedbackEl: nameError,
        defaultMsg: defaultNameError,
        formatValidator: validateNameFormat,
        queryKey: 'name',
        resultKey: 'nameExists',
        duplicateMsg: 'Ya existe un Pokémon con ese nombre.'
    });

    const cancelNumberCheck = attachLiveDuplicateCheck({
        input: pokedexNumber,
        feedbackEl: numberError,
        defaultMsg: defaultNumberError,
        formatValidator: validateNumberFormat,
        queryKey: 'pokedexNumber',
        resultKey: 'numberExists',
        duplicateMsg: 'Ya existe un Pokémon con ese número de Pokédex.'
    });

    description.addEventListener('input', validateDescription);

    // The upload component updates the file input before the event bubbles to the form.
    pokemonForm.addEventListener('change', (event) => {
        if (event.target === pokemonImage) {
            validateImage();
        }
    });
    pokemonForm.addEventListener('drop', validateImage);
    pokemonForm.querySelector('[data-remove-image-btn]')?.addEventListener('click', () => {
        resetFieldState(pokemonImage, imageError, defaultImageError);
        imageError.classList.remove('d-block');
    });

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
        }
    }

    pokemonForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (submitting) return;

        cancelNameCheck();
        cancelNumberCheck();

        validateNameFormat();
        validateNumberFormat();
        validateImage();
        validateDescription();

        if (!pokemonForm.checkValidity()) {
            pokemonForm.classList.add('was-validated');
            return;
        }

        const name = pokemonName.value.trim();
        const numberValue = pokedexNumber.value.trim();

        submitting = true;
        showLoader('Comprobando Pokémon...');

        try {
            const result = await fetchPokemonDuplicates({
                name,
                pokedexNumber: numberValue
            });
            if (pokemonName.value.trim() !== name || pokedexNumber.value.trim() !== numberValue) {
                return;
            }

            if (result.nameExists) {
                setFieldState(pokemonName, nameError, defaultNameError, 'Ya existe un Pokémon con ese nombre.');
            }
            if (result.numberExists) {
                setFieldState(pokedexNumber, numberError, defaultNumberError, 'Ya existe un Pokémon con ese número de Pokédex.');
            }
        } catch (error) {
            if (pokemonName.value.trim() !== name || pokedexNumber.value.trim() !== numberValue) {
                return;
            }
            setFieldState(pokemonName, nameError, defaultNameError, 'No se pudo comprobar si el Pokémon ya existe. Vuelve a intentarlo.');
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
                throw new Error('Invalid server response.');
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
}
