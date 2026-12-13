# My Fitness Progress — versão local

Site simples feito com HTML, CSS e JavaScript. Não usa Firebase nem precisa de conta.

## Como abrir no telemóvel
1. Descomprime o ficheiro ZIP.
2. Coloca a pasta num serviço de alojamento estático ou abre `index.html` num navegador compatível.
3. Para um funcionamento mais fiável no telemóvel, publica a pasta num alojamento estático HTTPS (por exemplo, GitHub Pages ou Netlify). O site continua sem Firebase e os dados ficam no armazenamento local do navegador desse dispositivo.

## Dados e cópias de segurança
- Os registos são guardados no `localStorage` do navegador.
- Usa **Exportar cópia** para guardar um ficheiro JSON.
- Usa **Importar cópia** para restaurar esse ficheiro. A importação substitui os dados atuais.
- Não limpes os dados do navegador sem antes exportar uma cópia.
- Os dados não são sincronizados entre dispositivos ou navegadores.

## Funcionalidades
- Registo de peso com data.
- Gráfico de evolução.
- Diário de exercícios com carga, séries e repetições.
- Apagar registos.
- Exportar e importar cópias de segurança.

Nota: o gráfico usa Chart.js através de CDN, por isso precisa de ligação à internet para carregar a biblioteca. O registo local continua a funcionar sem essa biblioteca, mas o gráfico não aparece.
