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
- Dois mapas: Central do Vale (cidade grande) e Lagoa da Pedra (interior, com foco em carga)
- Turno de 10 minutos, modo interminável ou Sandbox com dinheiro infinito, com loja de upgrades
- Configurações, recordes, dinheiro e upgrades ficam salvos apenas no seu navegador

## Como jogar

Baixe o projeto e abra o arquivo `index.html` no navegador.

Se preferir usar um servidor local, rode dentro da pasta do projeto:

```bash
python -m http.server 8123
```

Depois acesse `http://localhost:8123`.

É preciso um navegador atualizado com suporte a WebGL.

## Mapas

Escolha em **Nova partida > Mapa**. Trocar de mapa com uma partida em andamento pede um segundo clique, porque encerra a partida. Os recordes são separados por mapa; o dinheiro e os upgrades valem para os dois.

| Mapa | O que tem |
| --- | --- |
| Central do Vale | Cidade grande, estação central, porto e pátio de contêineres com entrada de caminhões. |
| Lagoa da Pedra | Cidade pequena de interior, lago com pontes, pedreira, estacionamento de vagões e oficina no canto inferior esquerdo. Muitos trens de carga e poucos de passageiros. |

Na Lagoa da Pedra:

- **Passageiros:** só o trem a diesel. Ele para na Estação Lagoa da Pedra; quem vem de Serra do Mel ou vai para lá para na Estação das Flores, na bifurcação das duas linhas.
- **Pedreira:** o trem de brita para na via de carregamento e o pórtico enche os vagões. A escavadeira carrega um caminhão, que sai cheio pela rua e volta vazio.
- **Oficina:** alguns cargueiros deixam os vagões no estacionamento, a locomotiva vai sozinha para o reparo, sobe no elevador, volta, engata e segue viagem.
- **Outras cargas:** minério, tanques, madeira e vagões fechados, além do trem comemorativo 2027.
- **Campo:** as vacas andam e pastam no pasto da parte de baixo do mapa.

As regras abaixo sobre Central do Vale, Estação Jardim, contêineres, caminhões e trens urbanos valem só para o mapa Central do Vale.

## Regras

| Elemento | Como funciona |
| --- | --- |
| Sinais | Clique na luz vermelha para liberar o trem. Ela volta a fechar quando ele passa. Se a via estiver ocupada ou reservada, o sinal não abre e o motivo aparece na tela. |
| Desvios (AMV) | Clique no número para escolher o caminho. O traço laranja mostra para onde ele está virado. |
| Paradas | Passageiros param na Central do Vale e, na linha de Alto Verde, também na Estação Jardim. Alguns cargueiros descarregam containers no pátio, e os caminhões levam os containers embora. Expressos passam direto. |
| Passagens de nível | As cancelas fecham sozinhas. Um trem parado sobre a rua gera reclamação. |
| Manutenção | De vez em quando um trem de reparos interdita uma via. Mande os outros trens por outra. |
| Composições | Passageiros chegam com 2 a 7 vagões e expressos com 3 a 6. Os trens de passageiros têm a cara dos trens urbanos do Rio, em duas pinturas: inox com cabine azul clara ou branco com cabine azul escura. |
| Trem comemorativo | Uma vez por turno, em um momento sorteado, o EP 2027 aparece: uma grande locomotiva a vapor puxando vagões de passageiros laranja. |
| Fim do turno | O turno dura cerca de 10 minutos na velocidade 1x. Três colisões encerram o jogo antes. |

### Tipos de partida

- **Turno:** cerca de 10 minutos, com recorde. Três colisões encerram o turno.
- **Interminável:** sem tempo limite e sem fim por colisões. As colisões continuam custando dinheiro. Para terminar, abra o menu e escolha **Encerrar partida**.
- **Sandbox:** modo livre para brincar, com dinheiro infinito e sem fim. Os upgrades podem ser comprados e removidos à vontade e ficam separados: nada feito no Sandbox altera o caixa, os upgrades ou os recordes das outras partidas. A Loja aberta pelo menu principal é sempre a das partidas normais.

### Modos

- **Assistido:** recusa sinais perigosos, mostra a rota e o próximo passo, e o botão **Preparar rota** faz uma etapa por você (custa R$ 10).
- **Operador:** sem proteção e sem dicas. Um sinal aberto na hora errada causa colisão.

### Frequência dos trens

Calma, Normal, Alta ou Intensa. Pode ser escolhida ao começar o turno ou alterada durante o jogo.

## Dinheiro e loja

Cada entrega rende dinheiro, e cada erro custa: saída errada, parada esquecida, colisão, reclamação na passagem de nível e trem recolhido. O caixa nunca fica negativo e vale para todas as partidas. A loja abre pelo botão **Loja**, pelo menu ou pela tecla `U`.

| Upgrade | Efeito | Preço |
| --- | --- | --- |
| Estação Central Automática | Abre os sinais e vira os desvios sozinha. Pode ser ligada e desligada (tecla `O`) | R$ 10.000 |
| Tarifas melhores | Cada entrega paga 15% a mais por nível | R$ 1.500, 3.500 e 7.000 |
| Locomotivas potentes | Trens 10% mais rápidos por nível | R$ 1.200, 2.500 e 5.000 |
| Embarque e guindaste turbo | Paradas e descargas 30% mais rápidas por nível | R$ 1.000 e 2.500 |
| Freio anticolisão | Os trens freiam antes de bater | R$ 4.500 |
| Seguro ferroviário | Colisões, multas e reboques custam a metade | R$ 2.000 |
| Equipe de manutenção extra | A via interditada é liberada na metade do tempo | R$ 1.500 |
| Patrocínio 2027 | O trem comemorativo passa mais vezes e paga o dobro | R$ 4.000 |

A Central Automática usa o intertravamento mesmo no modo Operador, evita admitir trens quando a malha está cheia e, se um deles ficar travado por muito tempo, manda recolher. Partidas em que ela foi usada não contam como recorde.

Para recomeçar do zero, use **Configurações > Zerar dinheiro e upgrades**.

## Controles

| Ação | Mouse e teclado | Toque |
| --- | --- | --- |
| Mover a câmera | Arrastar, `W` `A` `S` `D` ou setas | Arrastar |
| Aproximar e afastar | Roda do mouse, `+` e `-` | Pinça |
| Girar | Botão direito, `Q` e `E` | Girar com dois dedos |

| Tecla | Ação |
| --- | --- |
| `Espaço` | Pausar |
| `1` `2` `3` | Velocidade do jogo |
| `Tab` | Próximo trem |
| `F` | Focar e acompanhar o trem selecionado (ou o mais próximo) |
| `P` | Preparar rota (modo Assistido) |
| `H` | Segurar ou liberar o trem |
| `R` | Inverter o sentido |
| `C` | Seguir ou soltar o trem |
| `T` | Ver o mapa inteiro |
| `V` | Voltar à estação |
| `M` | Ligar ou desligar os efeitos sonoros |
| `L` | Trocar a iluminação |
| `U` | Abrir a loja |
| `O` | Ligar ou desligar a Central Automática |
| `Esc` | Desmarcar o trem ou abrir o menu |

## Cidade viva

Carros e pedestres circulam pelas ruas, o guindaste trabalha no pátio e, de tempos em tempos, bombeiros, ambulância e polícia saem para atender ocorrências. É tudo cenário: não exige nenhuma ação sua.

Os veículos de emergência usam pinturas do Rio de Janeiro: caminhão do CBMERJ, ambulância do SAMU 192 e viatura da PMERJ. As pinturas ficam reunidas em uma única imagem dentro de `js/liveries.js`, para o jogo continuar abrindo direto do arquivo.

Ao lado do pátio de cargas fica a entrada de caminhões. Eles chegam pela Avenida Brasil, fazem fila, são carregados pelo guindaste e saem pela Rua dos Ferroviários, tirando os containers do mapa. Quando um trem chega para descarregar, o guindaste dá prioridade a ele.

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
| `maps/valley.js`, `maps/stone_lake.js` | Trilhos, sinais, cidades e tráfego de cada mapa |
| `map.js`, `railway.js`, `repair.js` | Montagem do mapa, regras da ferrovia e trem de reparos |
| `economy.js`, `dispatcher.js` | Dinheiro, upgrades e Estação Central Automática |
| `traffic.js`, `trucks.js`, `emergency.js`, `police.js` | Trânsito, caminhões de carga, bombeiros, ambulância e polícia |
| `base3d.js`, `city.js`, `central3d.js`, `tracks.js`, `camera.js` | Cena 3D, cidade, estação central, trilhos e câmera |
| `fleet3d.js`, `liveries.js` | Modelos e pinturas dos veículos de emergência |
| `scenery_lake.js`, `quarry3d.js`, `vehicles.js`, `cars3d.js`, `rollingstock.js`, `steam3d.js`, `freight3d.js`, `trains3d.js`, `repair3d.js`, `crane.js`, `trucks3d.js`, `rescue3d.js`, `police3d.js` | Cenário da Lagoa da Pedra, modelos e animações 3D |
| `music.js`, `sounds.js`, `loading.js` | Músicas do menu e da partida, sons dos veículos e tela de carregamento |
| `i18n.js` | Textos em português e inglês |

## Tecnologias

HTML, CSS e JavaScript puro, sem etapa de build. Os gráficos usam [three.js](https://threejs.org/) r149, incluído em `vendor/` sob licença MIT. As músicas do menu e da partida são geradas pelo próprio navegador.

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE).

Criado por Face Off.
