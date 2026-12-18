document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('pokemon-grid');
    const loader = document.getElementById('scroll-loader');
    if (!grid) return;

    const baseCard = grid.firstElementChild ? grid.firstElementChild.cloneNode(true) : null;
    if (!baseCard) return;

    let currentPage = 1;
    let hasNext = true;
    let isLoading = false;

    const currentParams = new URLSearchParams(window.location.search);
    const search = currentParams.get('search') || '';
    const type = currentParams.get('type') || '';
    const gen = currentParams.get('gen') || '';

    function createPokemonCard(pokemon) {
        const col = baseCard.cloneNode(true);
        col.dataset.pokedex = pokemon.pokedexNumber;

        const link = col.querySelector('a');
        link.href = `/pokemon/${encodeURIComponent(pokemon.pokedexNumber)}`;

        const img = col.querySelector('img');
        img.src = `/uploads/${encodeURIComponent(pokemon.image)}`;
        img.alt = pokemon.name;

        col.querySelector('.Pokemon-Name').textContent = pokemon.name;
        col.querySelector('.tcg-icon').textContent = pokemon.typeIcon;
        col.querySelector('.Pokemon-Type-Label').textContent = pokemon.typeLabel;

        return col;
    }

    function pokemonExistsInGrid(pokedexNumber) {
        const safeId = String(pokedexNumber);
        return Boolean(grid.querySelector(`[data-pokedex="${CSS.escape(safeId)}"]`));
    }

    function stopListening() {
        document.removeEventListener('scroll', checkLoadMore);
        window.removeEventListener('resize', checkLoadMore);
    }

    function showNewPokemons(data) {
        if (data.currentPage > currentPage) {
            data.pokemons.forEach(function (pokemon) {
                if (!pokemonExistsInGrid(pokemon.pokedexNumber)) {
                    grid.appendChild(createPokemonCard(pokemon));
                }
            });
            currentPage = data.currentPage;
        }

        hasNext = Boolean(data.hasNext);
        isLoading = false;
        if (loader) loader.classList.add('d-none');

        if (!hasNext) {
            stopListening();
        } else {
            checkLoadMore();
        }
    }

    async function loadNextPage() {
        if (isLoading || !hasNext) return;

        isLoading = true;
        if (loader) loader.classList.remove('d-none');

        try {
            const params = new URLSearchParams({ page: currentPage + 1 });
            if (search) params.set('search', search);
            if (type) params.set('type', type);
            if (gen) params.set('gen', gen);

            const response = await fetch(`/api/pokemons?${params.toString()}`);
            if (!response.ok) throw new Error('Error fetching next page');

            const data = await response.json();

            setTimeout(function () {
                showNewPokemons(data);
            }, 1000);
        } catch (error) {
            console.error('Error loading more Pokemon:', error);
            isLoading = false;
            if (loader) loader.classList.add('d-none');
        }
    }

    function checkLoadMore() {
        if (!hasNext || isLoading) return;
        const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 150;
        if (nearBottom) {
            loadNextPage();
        }
    }

    document.addEventListener('scroll', checkLoadMore);
    window.addEventListener('resize', checkLoadMore);

    checkLoadMore();
});