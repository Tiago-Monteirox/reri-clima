# ReriClima

Protótipo web do ReriClima, um copiloto agronômico para cafeicultura irrigada no Cerrado Mineiro.

O sistema apresenta, em linguagem simples, quando irrigar e quando manter a suspensão de água durante a janela de Estresse Hídrico Controlado, combinando dados climáticos, simulação agronômica e visualização por talhão.

## Demo

Site publicado no GitHub Pages:

https://tiago-monteirox.github.io/reri-clima/

## Funcionalidades

- Login demonstrativo para produtor ou agrônomo.
- Recomendação diária de irrigação.
- Linha do tempo da safra.
- Previsão dos próximos 7 dias.
- Mapa ilustrativo da lavoura por talhão.
- Indicadores de água, energia e potencial de valorização do café.
- Detalhes técnicos do modelo de cálculo.

## Tecnologias

- HTML, CSS e JavaScript puro.
- Leaflet para mapa.
- Open-Meteo para dados climáticos quando disponível.
- GitHub Pages para hospedagem gratuita.

## Estrutura

```text
.
├── index.html
├── rericlima/
│   ├── app.js
│   ├── engine.js
│   ├── icons.js
│   ├── styles.css
│   ├── emblem.png
│   └── logo.png
└── README.md
```

## Rodar localmente

Basta abrir o arquivo `index.html` no navegador.

Se preferir servir por HTTP:

```bash
python3 -m http.server 8000
```

Depois acesse:

```text
http://localhost:8000
```

## Atualizar o deploy

Edite os arquivos, faça commit e envie para a branch `main`:

```bash
git add .
git commit -m "Atualiza site"
git push
```

O GitHub Pages publica automaticamente a nova versão após o push.

## Observação

Este é um protótipo de hackathon. Os números agronômicos e econômicos são demonstrativos e devem ser calibrados com dados reais de campo antes de uso operacional.
