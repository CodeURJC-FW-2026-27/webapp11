import fs from 'node:fs';
import path from 'node:path';
import { POKEMON_TYPES } from './constants.js';

// ============================================================================
// IMAGE UPLOAD CONTEXT & CLEANUP HELPERS
// ============================================================================
export function buildImageUploadContext({ inputId, label, required = false, imageFilename = '', imageAlt = '' }) {
    const hasInitialImage = Boolean(imageFilename);

    return {
        inputId,
        label,
        required,
        needsFileOnLoad: required && !hasInitialImage,
        hasInitialImage,
        initialImageUrl: hasInitialImage ? `/uploads/${imageFilename}` : '',
        initialImageAlt: imageAlt
    };
}

export function deleteCustomUploadedImage(filename) {
    if (!filename) return;

    const safeName = path.basename(filename);
    if (safeName === 'abilities.svg') return;

    // Keep seeded sample images in data/images/ intact
    const seededImagePath = new URL(`../data/images/${safeName}`, import.meta.url);
    if (fs.existsSync(seededImagePath)) return;

    const uploadedImagePath = `./uploads/${safeName}`;
    if (fs.existsSync(uploadedImagePath)) {
        fs.unlinkSync(uploadedImagePath);
    }
}

// ============================================================================
// CENTRALIZED ERROR RENDERING HELPER (Rubric Items 8, 28)
// ============================================================================
export function renderError(res, statusCode, { formName, title, errorType, message, errors, actionUrl, actionText }) {
    if (res.req?.accepts(['html', 'json']) === 'json') {
        const errorList = Array.isArray(errors) && errors.length > 0 ? errors : [message];
        return res.status(statusCode).json({ errors: errorList });
    }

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
    const selectedType = POKEMON_TYPES[req.body.type];
    const removeImage = req.body.removeImage === 'true';

    let image = existingPokemon?.image;
    if (req.file) {
        image = req.file.filename;
    } else if (removeImage) {
        image = undefined;
    }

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
        image,
        abilities: existingPokemon?.abilities || []
    };
}

// ----------------------------------------------------------------------------
// FORM DATA EXTRACTION HELPER FOR ABILITIES / MOVES
// ----------------------------------------------------------------------------
export function parseAbilityFormData(req, existingAbility) {
    const selectedType = POKEMON_TYPES[req.body.type?.toLowerCase()];
    const removeImage = req.body.removeImage === 'true';

    let image = existingAbility?.image || 'abilities.svg';
    let imageUploaded = existingAbility?.imageUploaded || false;

    if (req.file) {
        image = req.file.filename;
        imageUploaded = true;
    } else if (removeImage) {
        image = 'abilities.svg';
        imageUploaded = false;
    }

    return {
        id: existingAbility?.id || req.body.id || String(Date.now()),
        name: req.body.name,
        type: req.body.type,
        typeLabel: selectedType?.label || existingAbility?.typeLabel || req.body.type,
        typeIcon: selectedType?.icon || existingAbility?.typeIcon || '',
        category: req.body.category,
        power: Number(req.body.power),
        accuracy: Number(req.body.accuracy),
        pp: Number(req.body.pp),
        description: req.body.description,
        iconClass: existingAbility?.iconClass || 'fa-solid fa-bolt text-warning',
        image,
        imageUploaded
    };
}