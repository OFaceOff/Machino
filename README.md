<p align="center">
  <img src="docs/banner.svg" alt="Machino" width="480">
</p>

<p align="center">
  Jogo de controle ferroviário em 3D, visto de cima. Você cuida das vias, a cidade cuida do resto.
</p>

![Tela do jogo, com a Central do Vale, os sinais, os desvios e a lista de trens](docs/gameplay.jpg)

## Sobre

No Machino você é o controlador de tráfego ferroviário de uma cidade inteira. Abra sinais, vire os desvios e leve cada trem ao destino sem bater e, de preferência, no horário.

- Grátis, sem anúncios, sem rastreio e sem conta
- Roda no navegador, sem instalar nada, e funciona sem internet
- Disponível em português e inglês
- Configurações e recordes ficam salvos apenas no seu navegador

## Como jogar

Baixe o projeto e abra o arquivo `index.html` no navegador.

Se preferir usar um servidor local, rode dentro da pasta do projeto:

```bash
python -m http.server 8123
```

Depois acesse `http://localhost:8123`.

É preciso um navegador atualizado com suporte a WebGL.

## Regras

| Elemento | Como funciona |
| --- | --- |
| Sinais | Clique na luz vermelha para liberar o trem. Ela volta a fechar quando ele passa. Se a via estiver ocupada ou reservada, o sinal não abre e o motivo aparece na tela. |
| Desvios (AMV) | Clique no número para escolher o caminho. O traço laranja mostra para onde ele está virado. |
| Paradas | Passageiros param na Central do Vale e, na linha de Alto Verde, também na Estação Jardim. Alguns cargueiros descarregam containers no pátio. Expressos passam direto. |
| Passagens de nível | As cancelas fecham sozinhas. Um trem parado sobre a rua gera reclamação. |
| Manutenção | De vez em quando um trem de reparos interdita uma via. Mande os outros trens por outra. |
| Composições | Passageiros e expressos chegam com 3 a 6 vagões, e os trens de passageiros variam de cor. |
| Trem comemorativo | Uma vez por turno, em um momento sorteado, o EP 2027 aparece: uma grande locomotiva a vapor puxando os números 2, 0, 2 e 7 enfeitados. |
| Fim do turno | O turno dura cerca de 10 minutos na velocidade 1x. Três colisões encerram o jogo antes. |

### Modos

- **Assistido:** recusa sinais perigosos, mostra a rota e o próximo passo, e o botão **Preparar rota** faz uma etapa por você (custa 10 pontos).
- **Operador:** sem proteção e sem dicas. Um sinal aberto na hora errada causa colisão.

### Frequência dos trens

Calma, Normal, Alta ou Intensa. Pode ser escolhida ao começar o turno ou alterada durante o jogo.

## Controles

| Ação | Mouse e teclado | Toque |
| --- | --- | --- |
| Mover a câmera | Arrastar ou setas | Arrastar |
| Aproximar e afastar | Roda do mouse, `+` e `-` | Pinça |
| Girar | Botão direito, `Q` e `E` | Girar com dois dedos |

| Tecla | Ação |
| --- | --- |
| `Espaço` | Pausar |
| `1` `2` `3` | Velocidade do jogo |
| `Tab` | Próximo trem |
| `A` | Preparar rota (modo Assistido) |
| `H` | Segurar ou liberar o trem |
| `R` | Inverter o sentido |
| `C` | Seguir o trem |
| `F` | Ver o mapa inteiro |
| `V` | Voltar à estação |
| `M` | Ligar ou desligar os efeitos sonoros |
| `L` | Trocar a iluminação |
| `Esc` | Desmarcar o trem ou abrir o menu |

## Cidade viva

Carros e pedestres circulam pelas ruas, o guindaste trabalha no pátio e, de tempos em tempos, bombeiros, ambulância e polícia saem para atender ocorrências. É tudo cenário: não exige nenhuma ação sua.

Quando as cancelas começam a fechar, o sino da passagem de nível toca. Ele, as sirenes e o alarme de incêndio ficam mais fortes quando a câmera está perto. Para trocar um som, substitua o arquivo de mesmo nome em `assets/sounds/`. Os pontos de repetição de `police.mp3`, `housealarm.mp3` e `trainsignal.mp3` são definidos em `js/sounds.js` e podem precisar de ajuste.

## Estrutura do projeto

```
Machino/
├── index.html
├── style.css
├── assets/
│   ├── icon.svg
│   ├── logo.svg
│   └── sounds/         sirenes, alarme de incêndio e sino das cancelas
├── docs/               imagens deste README
├── js/
└── vendor/             three.js
```

| Arquivos em `js/` | Responsabilidade |
| --- | --- |
| `main.js`, `menu.js`, `interface.js` | Ciclo do jogo, menus, painel e atalhos |
| `map.js`, `railway.js`, `repair.js` | Mapa, regras da ferrovia e trem de reparos |
| `traffic.js`, `emergency.js`, `police.js` | Trânsito, bombeiros, ambulância e polícia |
| `base3d.js`, `city.js`, `tracks.js`, `camera.js` | Cena 3D, cidade, trilhos e câmera |
| `vehicles.js`, `rollingstock.js`, `steam3d.js`, `trains3d.js`, `repair3d.js`, `crane.js`, `rescue3d.js`, `police3d.js` | Modelos e animações 3D |
| `music.js`, `sounds.js` | Música do menu e sons dos veículos |
| `i18n.js` | Textos em português e inglês |

## Tecnologias

HTML, CSS e JavaScript puro, sem etapa de build. Os gráficos usam [three.js](https://threejs.org/) r149, incluído em `vendor/` sob licença MIT. A música do menu é gerada pelo próprio navegador.

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE).

Criado por Face Off.
