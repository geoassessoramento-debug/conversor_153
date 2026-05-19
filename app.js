// Definindo as projeções no Proj4js
// EPSG:4326 e 4674 usam graus geográficos. EPSG:31982 é UTM 22S
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");
proj4.defs("EPSG:4674", "+proj=longlat +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +no_defs");
proj4.defs("EPSG:31982", "+proj=utm +zone=22 +south +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");

let dadosMunicipios = null;

// Carrega o arquivo GeoJSON que está no seu repositório do GitHub
fetch('poligonos_mun_conex.geojson')
    .then(response => response.json())
    .then(data => {
        dadosMunicipios = data;
        console.log("Camada municipal carregada com sucesso!");
    });

function processarCoordenadas() {
    if (!dadosMunicipios) {
        alert("Aguarde o carregamento dos dados do mapa.");
        return;
    }

    const input = document.getElementById('coordenadasInput').value;
    const srcEntrada = document.getElementById('srcEntrada').value;
    const srcSaida = document.getElementById('srcSaida').value;

    // Divide a entrada por ponto e vírgula (;) para processar lote
    const linhas = input.split(';');
    let resultadoCSV = "Lat_Origem;Long_Origem;X_Destino;Y_Destino;Municipio;KM;Conexoes\n";

    linhas.forEach(linha => {
        if (!linha.trim()) return;
        
        // Separa latitude e longitude por vírgula
        const partes = linha.split(',');
        const lat = parseFloat(partes[0].trim());
        const lng = parseFloat(partes[1].trim());

        // 1. CONVERSÃO DE COORDENADAS (Exemplo simplificado de Decimais para UTM)
        let pontoConvertido;
        if (srcSaida === "31982") {
            // Proj4 usa [Longitude, Latitude]
            pontoConvertido = proj4("EPSG:4674", "EPSG:31982", [lng, lat]);
        } else {
            pontoConvertido = [lng, lat]; // Se não mudar o SRC
        }

        // 2. ANÁLISE ESPACIAL (Point-in-Polygon usando Turf.js)
        // Criamos um ponto no formato Turf (WGS84/SIRGAS decimal)
        const pt = turf.point([lng, lat]);
        let municipio = "Não encontrado";
        let km = "N/A";
        let conexoes = "N/A";

        // Varre os polígonos do seu GeoJSON para ver onde o ponto cai
        turf.featureEach(dadosMunicipios, function (currentFeature) {
            if (turf.booleanPointInPolygon(pt, currentFeature)) {
                // Altere os nomes das propriedades ('municipio', 'km') conforme os atributos reais do seu My Maps
                municipio = currentFeature.properties.municipio || currentFeature.properties.name || "Encontrado";
                km = currentFeature.properties.km || "N/A";
                conexoes = currentFeature.properties.conexoes || "N/A";
            }
        });

        // Adiciona a linha ao resultado final do CSV
        resultadoCSV += `${lat};${lng};${pontoConvertido[0].toFixed(2)};${pontoConvertido[1].toFixed(2)};${municipio};${km};${conexoes}\n`;
    });

    // 3. GERAR DOWNLOAD DO ARQUIVO CSV
    downloadCSV(resultadoCSV, "resultado_coordenadas.csv");
}

function downloadCSV(conteudoCSV, nomeArquivo) {
    const blob = new Blob([conteudoCSV], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", nomeArquivo);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
