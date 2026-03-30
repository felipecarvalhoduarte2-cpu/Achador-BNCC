/* script.js */
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const yearFilter = document.getElementById('yearFilter');
    const componentFilter = document.getElementById('componentFilter');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const resultsCount = document.getElementById('resultsCount');
    const copyAllBtn = document.getElementById('copyAllBtn');
    const resultsContainer = document.getElementById('resultsContainer');
    const toast = document.getElementById('toast');

    let allData = [];
    let filteredData = [];

    // Função de normalização (Ignora acentos e converte para minúsculas)
    const normalizeText = (text) => {
        if (!text) return "";
        return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };

    // 1. Onde os dados estão sendo carregados
    // Fazemos um fetch no arquivo dados.json para garantir que o projeto seja estático
    fetch('./dados.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Erro ao carregar o arquivo dados.json');
            }
            return response.json();
        })
        .then(data => {
            allData = data;
            filteredData = data;
            renderResults();
        })
        .catch(error => {
            console.error('Erro de Fetch:', error);
            resultsContainer.innerHTML = `
                <div class="empty-message">
                    <h3>Erro ao carregar os dados.</h3>
                    <p>Verifique se o arquivo <strong>dados.json</strong> está na mesma pasta do projeto.</p>
                </div>`;
            resultsCount.textContent = 'Erro';
        });

    // Função que aplica os filtros e busca em tempo real
    const filterData = () => {
        const query = normalizeText(searchInput.value);
        const year = yearFilter.value;
        const component = componentFilter.value;

        filteredData = allData.filter(item => {
            // Busca ignorando maiúsculas e acentos em múltiplos campos
            const textMatch = normalizeText(item.codigo).includes(query) || 
                              normalizeText(item.texto).includes(query) || 
                              normalizeText(item.componente).includes(query) ||
                              normalizeText(item.ano).includes(query);
            
            // Filtros exatos (se estiverem selecionados)
            const yearMatch = year === "" || item.ano === year;
            const componentMatch = component === "" || item.componente === component;

            return textMatch && yearMatch && componentMatch;
        });

        renderResults();
    };

    // Função para renderizar os resultados na página
    const renderResults = () => {
        resultsContainer.innerHTML = '';
        
        if (filteredData.length === 0) {
            resultsContainer.innerHTML = `
                <div class="empty-message">
                    <h3>Nenhum resultado encontrado.</h3>
                    <p>Tente buscar com outras palavras ou limpe os filtros.</p>
                </div>`;
            resultsCount.textContent = '0 resultados';
            return;
        }

        resultsCount.textContent = `${filteredData.length} ${filteredData.length === 1 ? 'resultado' : 'resultados'}`;

        filteredData.forEach(item => {
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-code">${item.codigo}</div>
                    <div class="card-badges">
                        <span class="badge">${item.ano}</span>
                        <span class="badge">${item.componente}</span>
                    </div>
                </div>
                <div class="card-text">
                    ${item.texto}
                </div>
                <div class="card-actions">
                    <button class="btn-secondary" onclick="copyToClipboard('${item.codigo}')">Copiar código</button>
                    <button class="btn-secondary" onclick="copyToClipboard('${item.codigo} - ${item.texto}')">Copiar código + habilidade</button>
                </div>
            `;
            resultsContainer.appendChild(card);
        });
    };

    // Listeners pros filtros (Atualização em tempo real sem botão de buscar)
    searchInput.addEventListener('input', filterData);
    yearFilter.addEventListener('change', filterData);
    componentFilter.addEventListener('change', filterData);

    // Limpar filtros
    clearFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        yearFilter.value = '';
        componentFilter.value = '';
        filterData(); // re-aplica filtro (mostrará tudo novamente)
    });

    // Copiar todos os resultados da tela
    copyAllBtn.addEventListener('click', () => {
        if (filteredData.length === 0) {
            showToast('Nada para copiar!');
            return;
        }
        
        // Formata os dados filtrados para texto contínuo
        const textToCopy = filteredData.map(item => `${item.codigo} (${item.ano} - ${item.componente}): ${item.texto}`).join('\n\n');
        copyToClipboard(textToCopy, 'Todos os resultados copiados!');
    });

    // Função que exibe a mensagem de Feedback (Toast)
    let toastTimeout;
    const showToast = (message = 'Copiado para a área de transferência!') => {
        toast.textContent = message;
        toast.classList.add('show');
        
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    };

    // Função de cópia usando a Clipboard API exposta pro escopo global
    window.copyToClipboard = (text, successMessage) => {
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                showToast(successMessage);
            }).catch(err => {
                console.error('Falha ao copiar: ', err);
                fallbackCopy(text, successMessage);
            });
        } else {
            fallbackCopy(text, successMessage);
        }
    };

    // Fallback para navegadores onde a Clipboard API possa falhar (ex: ambientes sem HTTPS localmente dependendo do navegador)
    const fallbackCopy = (text, successMessage) => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            if(successMessage) showToast(successMessage);
            else showToast();
        } catch (ex) {
            console.error('Fallback falhou', ex);
            showToast('Erro ao copiar.');
        }
        document.body.removeChild(textarea);
    };
});
