// Supported Pokémon generations (Gen I - IX)
export const POKEMON_GENERATIONS = [
    { value: 1, label: 'Gen I (Kanto)' },
    { value: 2, label: 'Gen II (Johto)' },
    { value: 3, label: 'Gen III (Hoenn)' },
    { value: 4, label: 'Gen IV (Sinnoh)' },
    { value: 5, label: 'Gen V (Unova)' },
    { value: 6, label: 'Gen VI (Kalos)' },
    { value: 7, label: 'Gen VII (Alola)' },
    { value: 8, label: 'Gen VIII (Galar)' },
    { value: 9, label: 'Gen IX (Paldea)' }
];

// Supported move categories
export const MOVE_CATEGORIES = [
    { value: 'Físico', label: 'Físico' },
    { value: 'Especial', label: 'Especial' },
    { value: 'Estado', label: 'Estado' }
];

// Pokémon elemental types with Spanish UI labels and custom font icons
export const POKEMON_TYPES = {
    normal:   { label: 'Normal', icon: 'c' },
    fire:     { label: 'Fuego', icon: 'r' },
    water:    { label: 'Agua', icon: 'w' },
    grass:    { label: 'Planta', icon: 'g' },
    electric: { label: 'Eléctrico', icon: 'l' },
    ice:      { label: 'Hielo', icon: 'w' },
    fighting: { label: 'Lucha', icon: 'f' },
    poison:   { label: 'Veneno', icon: 'p' },
    ground:   { label: 'Tierra', icon: 'f' },
    flying:   { label: 'Volador', icon: 'c' },
    psychic:  { label: 'Psíquico', icon: 'p' },
    bug:      { label: 'Bicho', icon: 'g' },
    rock:     { label: 'Roca', icon: 'f' },
    ghost:    { label: 'Fantasma', icon: 'p' },
    dragon:   { label: 'Dragón', icon: 'n' },
    dark:     { label: 'Siniestro', icon: 'd' },
    steel:    { label: 'Acero', icon: 'm' },
    fairy:    { label: 'Hada', icon: 'y' }
};