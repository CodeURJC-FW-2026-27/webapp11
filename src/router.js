/**
 * ============================================================================
 * ROTOMWEB DEX - APPLICATION ROUTER & CONTROLLER (src/router.js)
 * ============================================================================
 *
 * Central controller module implementing backend logic, database operations,
 * and routing for the RotomWeb Dex web application.
 *
 * QUICK REFERENCE / TABLE OF CONTENTS FOR DEFENSE:
 * ----------------------------------------------------------------------------
 * 1. MODULE IMPORTS
 *    - Express, Multer, constants, database, validators, and helpers
 *
 * 2. MAIN PAGE / POKÉDEX GRID WITH INFINITE SCROLL & FILTERS
 *    - GET  /                               : Main page with 6-item pagination, search & filters (Rubric Items 3, 4, 5)
 *    - GET  /api/pokemons                   : JSON endpoint for infinite scroll pagination
 *    - GET  /api/pokemons/exists            : JSON endpoint to check duplicate Pokémon name/number
 *    - GET  /api/pokemons/:id/abilities/exists : JSON endpoint to check duplicate move name
 *
 * 3. POKÉMON DETAIL VIEW & ASSOCIATED MOVES (Rubric Items 9, 10, 14, 15)
 *    - GET  /pokemon/:id                    : Single Pokémon detail view with move list
 *
 * 4. FORM VIEW: CREATE POKÉMON (Rubric Items 19, 29)
 *    - GET  /pokemon-form                   : Form to create a new Pokémon
 *
 * 5. SHARED HANDLER & ROUTES: CREATE AND EDIT POKÉMON (Rubric Items 6, 13, 19, 20)
 *    - savePokemon()                        : Shared create/edit handler
 *    - POST /NewPokemon                     : Create Pokémon in MongoDB & show confirmation
 *
 * 6. SHARED HANDLER & ROUTES: CREATE AND EDIT ABILITY / MOVE (Rubric Items 15, 18, 20)
 *    - saveAbility()                        : Shared create/edit handler
 *    - POST /NewAbility                     : Append move to Pokémon's array via $push
 *
 * 7. ROUTE: EDIT POKÉMON (Rubric Items 13, 20, 29)
 *    - POST /EditPokemon/:id                : Update Pokémon data & image in MongoDB
 *
 * 8. ROUTE: EDIT ABILITY / MOVE (Rubric Items 18, 20)
 *    - POST /EditAbility/:pId/:aId          : Update move in MongoDB using positional operator $
 *
 * 9. ROUTE: LOAD POKÉMON EDIT FORM (Rubric Items 12, 29)
 *    - GET  /pokemon/:id/edit               : Load edit form populated with current Pokémon data
 *
 * 10. ROUTE: LOAD ABILITY EDIT FORM (Rubric Item 17)
 *    - GET  /ability/:pId/:aId/edit         : Load move edit form with existing stats
 *
 * 11. ROUTE: DELETE POKÉMON (Rubric Items 11, 20)
 *    - POST /pokemon/:id/delete             : Remove Pokémon from MongoDB using findOneAndDelete
 *
 * 12. ROUTE: DELETE ABILITY / MOVE (Rubric Items 16, 20)
 *    - POST /pokemon/:pId/ability/:aId/delete : Remove move via $pull
 *
 * 13. API ROUTE: DELETE ABILITY / MOVE VIA AJAX
 *    - DELETE /api/pokemon/:pId/ability/:aId : JSON endpoint to delete move via AJAX
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// 1. MODULE IMPORTS
// ----------------------------------------------------------------------------
import express from 'express';
import multer from 'multer';
import { POKEMON_GENERATIONS, POKEMON_TYPES } from './constants.js';
import { pokemons, initDb } from './db.js';
import { validatePokemon, validateAbility, hasAbilityName } from './validators.js';
import {
    renderError,
    parsePokemonFormData,
    parseAbilityFormData,
    buildImageUploadContext,
    deleteCustomUploadedImage
} from './helpers.js';

/**
 * Multer middleware instance to store uploaded artwork into './uploads/' directory
 */
const upload = multer({ dest: './uploads/' });

// Execute database seeding immediately upon module load
await initDb();

// Create and export the Express Router instance
const router = express.Router();
export default router;

/**
 * Helper function to query paginated and filtered Pokémon from MongoDB.
 * Shared between GET / (initial render) and GET /api/pokemons (infinite scroll).
 */
async function getPaginatedPokemons(query) {
    const limit = 6;
    const currentPage = Math.max(1, parseInt(query.page) || 1);
    const searchQuery = (query.search || '').trim();
    const typeFilter = (query.type || '').trim();
    const genFilter = parseInt(query.gen);

    const filter = {};
    if (searchQuery) {
        const escapedSearch = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.name = { $regex: escapedSearch, $options: 'i' };
    }
    if (typeFilter) {
        filter.type = typeFilter;
    }
    if (!isNaN(genFilter)) {
        filter.generation = genFilter;
    }

    const totalPokemons = await pokemons.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalPokemons / limit));
    const safePage = Math.min(currentPage, totalPages);
    const skip = (safePage - 1) * limit;

    const pokemonList = await pokemons
        .find(filter)
        .skip(skip)
        .limit(limit)
        .toArray();

    return {
        pokemonList,
        safePage,
        hasNext: safePage < totalPages,
        searchQuery,
        typeFilter,
        genFilter
    };
}

// ============================================================================
// 2. MAIN PAGE / POKÉDEX GRID WITH INFINITE SCROLL & FILTERS
// ============================================================================
/**
 * GET /
 * Main view displaying the initial Pokémon card grid (first 6 elements).
 */
router.get('/', async (req, res) => {
    try {
        const {
            pokemonList,
            hasNext,
            searchQuery,
            typeFilter,
            genFilter
        } = await getPaginatedPokemons(req.query);

        // Mark the currently active type and generation for the sidebar and offcanvas menu
        const typesWithActive = Object.entries(POKEMON_TYPES).map(([value, info]) => ({
            value,
            label: info.label,
            icon: info.icon,
            active: value === typeFilter
        }));

        const generationsWithActive = POKEMON_GENERATIONS.map(g => ({
            ...g,
            active: g.value === genFilter
        }));

        // Find human-readable labels for the active filter banner
        const activeTypeObj = POKEMON_TYPES[typeFilter];
        const activeGenObj = POKEMON_GENERATIONS.find(g => g.value === genFilter);

        // Render index.html template with initial 6 Pokémon and filter context
        res.render('index', {
            types: typesWithActive,
            generations: generationsWithActive,
            pageTitle: 'Pokédex',
            isHome: true,
            pokemons: pokemonList,
            hasPokemons: pokemonList.length > 0,
            hasNext: hasNext,
            searchQuery: searchQuery,
            typeFilter: typeFilter,
            activeTypeLabel: activeTypeObj ? activeTypeObj.label : '',
            genFilter: !isNaN(genFilter) ? genFilter : '',
            activeGenLabel: activeGenObj ? activeGenObj.label : '',
            hasActiveFilter: Boolean(searchQuery || typeFilter || !isNaN(genFilter))
        });
    } catch (error) {
        console.error('Error querying pokemons in MongoDB:', error);
        renderError(res, 500, {
            formName: 'Página principal (Pokédex)',
            title: 'Error interno del servidor',
            errorType: 'Error Interno del Servidor (HTTP 500)',
            message: 'Ocurrió un error inesperado al cargar la lista de Pokémon.',
            errors: ['No se pudo conectar con la base de datos o la consulta falló'],
            actionUrl: '/',
            actionText: 'Reintentar'
        });
    }
});

/**
 * GET /api/pokemons
 * JSON endpoint used by AJAX infinite scroll to fetch the next 6 Pokémon.
 */
router.get('/api/pokemons', async (req, res) => {
    try {
        const { pokemonList, safePage, hasNext } = await getPaginatedPokemons(req.query);
        res.json({
            pokemons: pokemonList,
            currentPage: safePage,
            hasNext: hasNext
        });
    } catch (error) {
        console.error('Error loading more pokemons:', error);
        res.status(500).json({ error: 'Error al cargar más Pokémon.' });
    }
});

/**
 * GET /api/pokemons/exists
 * JSON endpoint used by AJAX form validation to check if a Pokémon name or
 * Pokédex number already exists in MongoDB (excluding the current Pokémon when editing).
 */
router.get('/api/pokemons/exists', async (req, res) => {
    try {
        const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
        const pokedexNumber = Number(req.query.pokedexNumber);
        const excludeNumber = Number(req.query.excludeNumber);

        const excludeFilter = Number.isInteger(excludeNumber) && excludeNumber > 0
            ? { pokedexNumber: { $ne: excludeNumber } }
            : {};

        let nameExists = false;
        if (name) {
            const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const existingName = await pokemons.findOne({
                ...excludeFilter,
                name: { $regex: `^${escapedName}$`, $options: 'i' }
            });
            nameExists = Boolean(existingName);
        }

        let numberExists = false;
        if (Number.isInteger(pokedexNumber) && pokedexNumber > 0) {
            const existingNumber = await pokemons.findOne({
                $and: [excludeFilter, { pokedexNumber }]
            });
            numberExists = Boolean(existingNumber);
        }

        res.json({ nameExists, numberExists });
    } catch (error) {
        console.error('Error checking Pokemon duplicates:', error);
        res.status(500).json({ error: 'Error interno del servidor al comprobar duplicados.' });
    }
});

router.get('/api/pokemons/:id/abilities/exists', async (req, res) => {
    try {
        const name = req.query.name;
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Escribe el nombre del movimiento.' });
        }

        const pokemon = await pokemons.findOne({ pokedexNumber: Number(req.params.id) });
        if (!pokemon) {
            return res.status(404).json({ error: 'El Pokémon no existe.' });
        }

        res.json({ exists: hasAbilityName(pokemon, name, req.query.excludeId) });
    } catch (error) {
        console.error('Error checking ability duplicates:', error);
        res.status(500).json({ error: 'Error interno del servidor al comprobar el movimiento.' });
    }
});

// ============================================================================
// 3. POKÉMON DETAIL VIEW & ASSOCIATED MOVES (Rubric Items 9, 10, 14, 15)
// ============================================================================
/**
 * GET /pokemon/:id
 * Displays the complete profile of a single Pokémon identified by its pokedexNumber.
 * Shows all primary attributes, artwork, action buttons, list of moves, and the form to add moves.
 */
router.get('/pokemon/:id', async (req, res) => {
    // Query MongoDB by pokedexNumber (unique integer ID)
    const pokemon = await pokemons.findOne({ pokedexNumber: parseInt(req.params.id) });
    if (!pokemon) {
        // Return 404 page if Pokémon does not exist (Rubric Item 8)
        return res.status(404).render('error', {
            pageTitle: 'Error 404 - Pokémon no encontrado',
            isDynamic: true,
            iconClass: 'fa-magnifying-glass-chart text-danger',
            title: 'Pokémon no encontrado',
            badgeClass: 'bg-danger text-white',
            errorType: 'Recurso No Encontrado (HTTP 404)',
            message: 'El Pokémon solicitado no existe en la base de datos.',
            actionUrl: '/',
            actionText: 'Volver a la Pokédex',
            backUrl: '/pokemon-form',
            backText: 'Registrar un nuevo Pokémon'
        });
    }
    
    // Prepare elemental types list for the "Add Move" form select dropdown
    const types = Object.entries(POKEMON_TYPES).map(([value, info]) => ({
        value,
        label: info.label
    }));

    // Prepare uploaded move images URLs for Mustache template rendering
    pokemon.abilities = (pokemon.abilities || []).map(ability => ({
        ...ability,
        imageUrl: ability.imageUploaded && ability.image
            ? `/uploads/${ability.image}`
            : ''
    }));

    // Render pokemon.html template
    res.render('pokemon', {
        pokemon: pokemon,
        types: types,
        isEdit: false,
        formAction: '/NewAbility',
        imageUpload: buildImageUploadContext({
            inputId: 'ability-image',
            label: 'Imagen del movimiento:'
        })
    });
});

// ============================================================================
// 4. FORM VIEW: CREATE POKÉMON (Rubric Items 19, 29)
// ============================================================================
/**
 * GET /pokemon-form
 * Renders the form to register a new Pokémon.
 * Reuses the 'pokemon-form.html' view with isEdit: false (Rubric Item 29).
 */
router.get('/pokemon-form', (req, res) => {
    const types = Object.entries(POKEMON_TYPES).map(([value, info]) => ({
        value,
        label: info.label,
        selected: false
    }));

    const generations = POKEMON_GENERATIONS.map(g => ({
        value: g.value,
        label: g.label,
        selected: false
    }));

    res.render('pokemon-form', {
        pageTitle: 'Crear Pokémon',
        isNew: true,
        isEdit: false,
        formAction: '/NewPokemon',
        types,
        generations,
        imageUpload: buildImageUploadContext({
            inputId: 'pokemon-image',
            label: 'Imagen:',
            required: true
        })
    });
});

// ============================================================================
// 5. SHARED HANDLER & ROUTES: CREATE AND EDIT POKÉMON (Rubric Items 6, 13, 19, 20)
// ============================================================================
/**
 * Shared handler for creating (isEdit = false) and updating (isEdit = true) a Pokémon.
 * Responds with JSON ({ pokemon, redirectUrl }) when requested via AJAX,
 * or renders error/confirmation HTML templates for non-JS fallback.
 */
async function savePokemon(req, res, isEdit) {
    const wantsJson = req.accepts(['html', 'json']) === 'json';
    const routePokemonId = Number(req.params.id);
    const formPath = isEdit ? `/pokemon/${routePokemonId}/edit` : '/pokemon-form';
    const formName = isEdit
        ? `Formulario: Editar Pokémon (${formPath})`
        : 'Formulario: Crear Nuevo Pokémon (/pokemon-form)';

    try {
        let existingPokemon = null;

        if (isEdit) {
            existingPokemon = await pokemons.findOne({ pokedexNumber: routePokemonId });

            if (!existingPokemon) {
                return renderError(res, 404, {
                    formName,
                    title: 'Pokémon no encontrado',
                    errorType: 'Recurso No Encontrado (HTTP 404)',
                    message: 'No se puede editar el Pokémon porque no existe en la base de datos.',
                    errors: ['El Pokémon solicitado no existe'],
                    actionUrl: '/',
                    actionText: 'Volver a la Pokédex'
                });
            }
        }

        const pokemonData = parsePokemonFormData(req, existingPokemon);
        const errors = await validatePokemon(pokemonData, existingPokemon?._id);

        if (errors.length > 0) {
            console.log('Errors:', errors);
            return renderError(res, 400, {
                formName,
                title: isEdit ? 'Error al actualizar el Pokémon' : 'Error al registrar el Pokémon',
                errorType: 'Error de Validación (HTTP 400)',
                message: isEdit
                    ? 'No se pudieron guardar los cambios debido a los siguientes errores:'
                    : 'No se pudo registrar el Pokémon debido a los siguientes errores:',
                errors,
                actionUrl: formPath,
                actionText: isEdit ? 'Volver al formulario de edición' : 'Volver al formulario de creación'
            });
        }

        if (isEdit) {
            await pokemons.updateOne(
                { _id: existingPokemon._id },
                { $set: pokemonData }
            );

            if (existingPokemon.image && existingPokemon.image !== pokemonData.image) {
                deleteCustomUploadedImage(existingPokemon.image);
            }
        } else {
            await pokemons.insertOne(pokemonData);
        }

        if (wantsJson) {
            return res.status(isEdit ? 200 : 201).json({
                pokemon: pokemonData,
                redirectUrl: `/pokemon/${pokemonData.pokedexNumber}`
            });
        }

        res.render('confirmation', {
            pageTitle: isEdit ? 'Pokémon Actualizado' : 'Pokémon Registrado',
            title: isEdit ? '¡Pokémon actualizado con éxito!' : '¡Pokémon creado con éxito!',
            message: isEdit
                ? `Los datos del Pokémon "${pokemonData.name}" (#${pokemonData.formattedNumber}) se han actualizado correctamente.`
                : `El Pokémon "${pokemonData.name}" (#${pokemonData.formattedNumber}) ha sido registrado correctamente en la Pokédex.`,
            actionUrl: `/pokemon/${pokemonData.pokedexNumber}`,
            actionText: 'Ver Pokémon',
            pokemon: pokemonData
        });
    } catch (error) {
        console.error('Error saving Pokemon:', error);
        return renderError(res, 500, {
            formName,
            title: 'Error interno del servidor',
            errorType: 'Error Interno del Servidor (HTTP 500)',
            message: 'Ocurrió un error inesperado al intentar guardar el Pokémon.',
            errors: ['No se pudo guardar el Pokémon en el servidor.'],
            actionUrl: formPath,
            actionText: isEdit ? 'Volver al formulario de edición' : 'Volver al formulario de creación'
        });
    }
}

router.post('/NewPokemon', upload.single('image'), (req, res) => savePokemon(req, res, false));

// ============================================================================
// 6. SHARED HANDLER & ROUTES: CREATE AND EDIT ABILITY / MOVE (Rubric Items 15, 18, 20)
// ============================================================================
/**
 * Shared handler for creating (isEdit = false) and updating (isEdit = true) a move.
 */
async function saveAbility(req, res, isEdit) {
    const wantsJson = req.accepts(['html', 'json']) === 'json';
    let pokemonId = Number(isEdit ? req.params.pokemon_id : req.body.pokemon_id);
    let abilityId = isEdit ? req.params.ability_id : null;
    let formPath = `/pokemon/${pokemonId}`;
    let formName = isEdit
        ? `Formulario: Editar Movimiento (${formPath})`
        : `Formulario: Crear Movimiento (${formPath})`;

    try {
        let pokemon = null;
        let originalAbility = null;

        if (isEdit) {
            pokemon = await pokemons.findOne({ pokedexNumber: pokemonId });

            if (!pokemon) {
                return renderError(res, 404, {
                    formName,
                    title: 'Pokémon no encontrado',
                    errorType: 'Recurso No Encontrado (HTTP 404)',
                    message: 'No se puede editar el movimiento porque el Pokémon no existe.',
                    errors: ['El Pokémon solicitado no existe'],
                    actionUrl: '/',
                    actionText: 'Volver a la Pokédex'
                });
            }

            originalAbility = pokemon.abilities.find(
                ability => String(ability.id) === abilityId
            );

            if (!originalAbility) {
                return renderError(res, 404, {
                    formName,
                    title: 'Movimiento no encontrado',
                    errorType: 'Recurso No Encontrado (HTTP 404)',
                    message: 'El movimiento que intentas editar no existe en este Pokémon.',
                    errors: ['El movimiento no existe'],
                    actionUrl: `/pokemon/${pokemonId}`,
                    actionText: 'Volver a la ficha del Pokémon'
                });
            }
        }

        let ability = parseAbilityFormData(req, originalAbility);
        let errors = await validateAbility(pokemonId, ability, abilityId);

        if (errors.length > 0) {
            console.log('Errors:', errors);
            return renderError(res, 400, {
                formName,
                title: isEdit ? 'Error al actualizar el movimiento' : 'Error al añadir el movimiento',
                errorType: 'Error de Validación (HTTP 400)',
                message: isEdit
                    ? 'No se pudieron guardar los cambios del movimiento debido a los siguientes errores:'
                    : 'No se pudo añadir el movimiento debido a los siguientes errores:',
                errors,
                actionUrl: Number.isFinite(pokemonId) ? formPath : '/',
                actionText: isEdit
                    ? 'Volver a editar el movimiento'
                    : (Number.isFinite(pokemonId) ? 'Volver a la ficha del Pokémon' : 'Volver a la Pokédex')
            });
        }

        if (isEdit) {
            await pokemons.updateOne(
                { pokedexNumber: pokemonId, 'abilities.id': originalAbility.id },
                { $set: { 'abilities.$': ability } }
            );

            if (originalAbility.imageUploaded && originalAbility.image !== ability.image) {
                deleteCustomUploadedImage(originalAbility.image);
            }
        } else {
            const result = await pokemons.updateOne(
                { pokedexNumber: pokemonId },
                { $push: { abilities: ability } }
            );
            if (wantsJson && !result.matchedCount) {
                return res.status(404).json({ errors: ['El Pokémon no existe.'] });
            }
        }

        if (wantsJson) {
            return res.render('ability-card', {
                ...ability,
                pokemon: { pokedexNumber: pokemonId },
                imageUrl: ability.imageUploaded ? '/uploads/' + ability.image : ''
            }, (error, html) => {
                if (error) {
                    return res.status(500).json({
                        errors: ['El movimiento se guardó, pero no se pudo mostrar. Recarga la ficha para verlo.']
                    });
                }
                res.status(isEdit ? 200 : 201).json({ ability, html });
            });
        }

        pokemon = await pokemons.findOne({ pokedexNumber: pokemonId });

        res.render('confirmation', {
            pageTitle: isEdit ? 'Movimiento Actualizado' : 'Movimiento Añadido',
            title: isEdit ? '¡Movimiento actualizado con éxito!' : '¡Movimiento añadido con éxito!',
            message: isEdit
                ? `El movimiento "${ability.name}" ha sido actualizado correctamente en la ficha de ${pokemon ? pokemon.name : 'Pokémon'}.`
                : `El movimiento "${ability.name}" ha sido añadido correctamente a la ficha de ${pokemon ? pokemon.name : 'Pokémon'}.`,
            actionUrl: `/pokemon/${pokemonId}`,
            actionText: 'Volver a la ficha del Pokémon',
            pokemon
        });
    } catch (error) {
        console.error('Error saving ability:', error);
        return renderError(res, 500, {
            formName,
            title: 'Error interno del servidor',
            errorType: 'Error Interno del Servidor (HTTP 500)',
            message: 'Ocurrió un error inesperado al intentar guardar el movimiento.',
            errors: ['No se pudo guardar el movimiento en el servidor.'],
            actionUrl: Number.isFinite(pokemonId) ? formPath : '/',
            actionText: Number.isFinite(pokemonId) ? 'Volver a la ficha del Pokémon' : 'Volver a la Pokédex'
        });
    }
}

router.post('/NewAbility', upload.single('image'), (req, res) => saveAbility(req, res, false));

// ============================================================================
// 7. ROUTE: EDIT POKÉMON (Rubric Items 13, 20, 29)
// ============================================================================
router.post('/EditPokemon/:id', upload.single('image'), (req, res) => savePokemon(req, res, true));

// ============================================================================
// 8. ROUTE: EDIT ABILITY / MOVE (Rubric Items 18, 20)
// ============================================================================
router.post('/EditAbility/:pokemon_id/:ability_id', upload.single('image'), (req, res) => saveAbility(req, res, true));

// ============================================================================
// 9. ROUTE: LOAD POKÉMON EDIT FORM (Rubric Items 12, 29)
// ============================================================================
/**
 * GET /pokemon/:id/edit
 * Renders the pre-populated form to edit an existing Pokémon.
 * Reuses the 'pokemon-form.html' template with isEdit: true (Rubric Item 29).
 */
router.get('/pokemon/:id/edit', async (req, res) => {
    let pokemonId = Number(req.params.id);

    let pokemon = await pokemons.findOne({
        pokedexNumber: pokemonId
    });

    if (!pokemon) {
        return renderError(res, 404, {
            formName: `Editar Pokémon (/pokemon/${pokemonId}/edit)`,
            title: 'Pokémon no encontrado',
            errorType: 'Recurso No Encontrado (HTTP 404)',
            message: 'El Pokémon que intentas editar no existe en la base de datos.',
            errors: ['El Pokémon no existe'],
            actionUrl: '/',
            actionText: 'Volver a la Pokédex'
        });
    }

    // Mark current Pokémon's elemental type as selected in the dropdown
    const types = Object.entries(POKEMON_TYPES).map(([value, info]) => ({
        value,
        label: info.label,
        selected: pokemon.type === value
    }));

    // Mark current Pokémon's generation as selected in the dropdown
    const generations = POKEMON_GENERATIONS.map(g => ({
        value: g.value,
        label: g.label,
        selected: pokemon.generation === g.value
    }));

    // Render unified form in edit mode
    res.render('pokemon-form', {
        pageTitle: `Editar ${pokemon.name}`,
        pokemon,
        isEdit: true,
        formAction: `/EditPokemon/${pokemonId}`,
        types,
        generations,
        imageUpload: buildImageUploadContext({
            inputId: 'pokemon-image',
            label: 'Imagen (opcional, mantiene la actual si no subes ninguna):',
            required: true,
            imageFilename: pokemon.image,
            imageAlt: pokemon.name
        })
    });
});

// ============================================================================
// 10. ROUTE: LOAD ABILITY EDIT FORM (Rubric Item 17)
// ============================================================================
/**
 * GET /ability/:pokemon_id/:ability_id/edit
 * Renders the pre-populated edit form for a secondary entity (Move / Ability).
 */
router.get('/ability/:pokemon_id/:ability_id/edit', async (req, res) => {
    let pokemonId = Number(req.params.pokemon_id);
    let abilityId = req.params.ability_id;

    // Verify parent Pokémon exists
    let pokemon = await pokemons.findOne({
        pokedexNumber: pokemonId
    });

    if (!pokemon) {
        return renderError(res, 404, {
            formName: `Editar Movimiento (/ability/${pokemonId}/${abilityId}/edit)`,
            title: 'Pokémon no encontrado',
            errorType: 'Recurso No Encontrado (HTTP 404)',
            message: 'El Pokémon asociado al movimiento no existe.',
            errors: ['El Pokémon no existe'],
            actionUrl: '/',
            actionText: 'Volver a la Pokédex'
        });
    }

    // Locate the ability within the parent Pokémon's abilities
    let ability = pokemon.abilities?.find(
        item => String(item.id) === abilityId
    );

    if (!ability) {
        return renderError(res, 404, {
            formName: `Editar Movimiento (/ability/${pokemonId}/${abilityId}/edit)`,
            title: 'Movimiento no encontrado',
            errorType: 'Recurso No Encontrado (HTTP 404)',
            message: 'El movimiento que intentas editar no existe en este Pokémon.',
            errors: ['El movimiento no existe'],
            actionUrl: `/pokemon/${pokemonId}`,
            actionText: 'Volver a la ficha del Pokémon'
        });
    }

    // Mark current ability's type as selected in dropdown
    const types = Object.entries(POKEMON_TYPES).map(([value, info]) => ({
        value,
        label: info.label,
        selected: (ability.type || '').toLowerCase() === value || (ability.typeLabel || '').toLowerCase() === info.label.toLowerCase()
    }));

    // Render ability edit form partial for inline insertion
    res.render('ability-form', {
        pokemon,
        ability,
        isEdit: true,
        formAction: `/EditAbility/${pokemonId}/${abilityId}`,
        types,
        imageUpload: buildImageUploadContext({
            inputId: `ability-image-${abilityId}`,
            label: 'Imagen del movimiento:',
            imageFilename: ability.imageUploaded ? ability.image : '',
            imageAlt: ability.name
        })
    });
});

// ============================================================================
// 11. ROUTE: DELETE POKÉMON (Rubric Items 11, 20)
// ============================================================================
/**
 * POST /pokemon/:id/delete
 * Deletes the primary entity (Pokémon) from MongoDB:
 * 1. Extracts pokedexNumber from params.
 * 2. Calls pokemons.findOneAndDelete({ pokedexNumber: id }).
 * 3. Renders confirmation page redirecting back to main Pokédex grid.
 */
router.post('/pokemon/:id/delete', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return renderError(res, 400, {
                formName: `Borrar Pokémon (/pokemon/${req.params.id})`,
                title: 'Identificador inválido',
                errorType: 'Error de Validación (HTTP 400)',
                message: 'El número de Pokédex indicado no es válido.',
                errors: ['El número de Pokédex indicado no es válido.'],
                actionUrl: '/',
                actionText: 'Volver a la Pokédex'
            });
        }

        // Delete document matching the pokedexNumber
        const pokemon = await pokemons.findOneAndDelete({ pokedexNumber: id });

        if (!pokemon) {
            return renderError(res, 404, {
                formName: `Borrar Pokémon (/pokemon/${id})`,
                title: 'Pokémon no encontrado',
                errorType: 'Recurso No Encontrado (HTTP 404)',
                message: 'El Pokémon que intentas eliminar no existe en la base de datos.',
                errors: ['El Pokémon solicitado no existe.'],
                actionUrl: '/',
                actionText: 'Volver a la Pokédex'
            });
        }

        deleteCustomUploadedImage(pokemon.image);
        for (const ability of pokemon.abilities || []) {
            if (ability.imageUploaded) {
                deleteCustomUploadedImage(ability.image);
            }
        }

        if (req.accepts(['html', 'json']) === 'json') {
            return res.json({ deleted: true });
        }

        res.redirect('/');

    } catch (error) {
        console.error('Error deleting pokemon:', error);
        return renderError(res, 500, {
            formName: `Borrar Pokémon (/pokemon/${req.params.id})`,
            title: 'Error interno del servidor',
            errorType: 'Error Interno del Servidor (HTTP 500)',
            message: 'Ocurrió un error al eliminar el Pokémon de la base de datos.',
            errors: ['No se pudo eliminar el Pokémon en el servidor.'],
            actionUrl: `/pokemon/${req.params.id}`,
            actionText: 'Volver al Pokémon'
        });
    }
});

// ============================================================================
// 12. ROUTE: DELETE ABILITY / MOVE (Rubric Items 16, 20)
// ============================================================================
/**
 * POST /pokemon/:pokemon_id/ability/:ability_id/delete
 * Deletes a secondary entity (Move) from a Pokémon's embedded array:
 * 1. Matches parent Pokémon by pokedexNumber.
 * 2. Uses MongoDB $pull operator to remove the ability object with matching id.
 * 3. Renders confirmation page with button returning to the Pokémon's profile.
 */
router.post('/pokemon/:pokemon_id/ability/:ability_id/delete', async (req, res) => {
    const pokemonId = Number(req.params.pokemon_id);
    const abilityId = String(req.params.ability_id);

    // Remove the ability matching the specified id from the abilities array using $pull
    await pokemons.updateOne(
        { pokedexNumber: pokemonId },
        { $pull: { abilities: { id: abilityId } } }
    );

    // Render reusable confirmation page
    res.render('confirmation', {
        pageTitle: 'Movimiento Eliminado',
        title: '¡Movimiento eliminado con éxito!',
        message: 'El movimiento ha sido eliminado correctamente del Pokémon.',
        actionUrl: `/pokemon/${pokemonId}`,
        actionText: 'Volver a la ficha del Pokémon'
    });
});

// ============================================================================
// 13. API ROUTE: DELETE ABILITY / MOVE VIA AJAX
// ============================================================================
/**
 * DELETE /api/pokemon/:pokemon_id/ability/:ability_id
 * JSON endpoint used by AJAX to remove a move from a Pokémon's abilities array.
 * Cleans up any custom uploaded ability image and returns HTTP 400, 404, or 500 on error.
 */
router.delete('/api/pokemon/:pokemon_id/ability/:ability_id', async (req, res) => {
    try {
        const pokemonId = Number(req.params.pokemon_id);
        const abilityId = String(req.params.ability_id);

        if (!Number.isInteger(pokemonId) || pokemonId <= 0) {
            return res.status(400).json({
                error: 'El identificador del Pokémon no es válido.'
            });
        }

        const pokemon = await pokemons.findOne({ pokedexNumber: pokemonId });
        if (!pokemon) {
            return res.status(404).json({
                error: 'No se encontró el Pokémon especificado en la base de datos.'
            });
        }

        const targetAbility = (pokemon.abilities || []).find(
            item => String(item.id) === abilityId
        );
        if (!targetAbility) {
            return res.status(404).json({
                error: 'No se encontró el movimiento especificado en este Pokémon.'
            });
        }

        const result = await pokemons.updateOne(
            { pokedexNumber: pokemonId },
            { $pull: { abilities: { id: abilityId } } }
        );

        if (result.modifiedCount === 0) {
            return res.status(404).json({
                error: 'No se pudo eliminar el movimiento especificado.'
            });
        }

        if (targetAbility.imageUploaded) {
            deleteCustomUploadedImage(targetAbility.image);
        }

        res.json({
            message: 'Movimiento eliminado correctamente.',
            abilityId
        });
    } catch (error) {
        console.error('Error deleting ability via AJAX:', error);
        res.status(500).json({
            error: 'Error interno del servidor al intentar eliminar el movimiento.'
        });
    }
});