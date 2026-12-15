document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('pokemon-grid');
    const loader = document.getElementById('scroll-loader');
    if (!grid) return;

    let currentPage = 1;
    let hasNext = true;
    let isLoading = false;

    // Read active filters from current URL
    const currentParams = new URLSearchParams(window.location.search);
    const search = currentParams.get('search') || '';
    const type = currentParams.get('type') || '';
    const gen = currentParams.get('gen') || '';

    function createPokemonCard(pokemon) {
        const col = document.createElement('div');
        col.className = 'col-lg-4 col-md-6 col-sm-6 col-12';

        col.innerHTML = `
            <a href="/pokemon/${pokemon.pokedexNumber}"
                class="wb-traffic-inner notika-shadow sm-res-mg-t-30 tb-res-mg-t-30 text-decoration-none">
                <img src="/uploads/${pokemon.image}" height="100" width="100" alt="${pokemon.name}">
                <div class="Pokemon">
                    <h2><span class="Pokemon-Name">${pokemon.name}</span></h2>
                    <p><span class="Pokemon-Type"><span class="tcg-icon">${pokemon.typeIcon}</span>${pokemon.typeLabel}</span></p>
                </div>
            </a>
        `;

        return col;
    }
function showNewPokemons(data) {
        if (data.currentPage > currentPage) {
            data.pokemons.forEach(function (pokemon) {
                grid.appendChild(createPokemonCard(pokemon));
            });
            currentPage = data.currentPage;
        }

        hasNext = data.hasNext;
        isLoading = false;
        if (loader) loader.classList.add('d-none');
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
        const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 150;
        if (nearBottom) {
            loadNextPage();
        }
    }

    document.addEventListener('scroll', checkLoadMore);
    window.addEventListener('resize', checkLoadMore);

    // Check immediately on initial load in case 6 cards fit without a scrollbar
    checkLoadMore();
});