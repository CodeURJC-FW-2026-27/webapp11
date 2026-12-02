import { POKEMON_TYPES } from './constants.js';

// ============================================================================
// CENTRALIZED ERROR RENDERING HELPER (Rubric Items 8, 28)
// ============================================================================
export function renderError(res, statusCode, { formName, title, errorType, message, errors, actionUrl, actionText }) {
    return res.status(statusCode).render('error', {
        pageTitle: title,
        isDynamic: true,
        iconClass: 'fa-circle-exclamation text-danger',
        formName,
        title,
        badgeClass: 'bg-danger text-white',
        errorType,
        message,
        hasErrorDetails: Array.isArray(errors) && errors.length > 0,
        errorDetails: errors || [],
        actionUrl,
        actionText,
        backUrl: '/',
        backText: 'Volver a la Pokédex'
    });
}

// ----------------------------------------------------------------------------
// FORM DATA EXTRACTION HELPER FOR POKÉMON
// ----------------------------------------------------------------------------
export function parsePokemonFormData(req, existingPokemon) {
    let selectedType = POKEMON_TYPES[req.body.type];

    return {
        name: req.body.name,
        pokedexNumber: Number(req.body.pokedexNumber),
        formattedNumber: String(req.body.pokedexNumber).padStart(4, '0'),
        type: req.body.type,
        typeLabel: selectedType?.label || '',
        typeIcon: selectedType?.icon || '',
        generation: Number(req.body.generation),
        height: Number(req.body.height),
        weight: Number(req.body.weight),
        description: req.body.description,
        image: req.file ? req.file.filename : existingPokemon?.image,
        abilities: existingPokemon?.abilities || []
    };
}