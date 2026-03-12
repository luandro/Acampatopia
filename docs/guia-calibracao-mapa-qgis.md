# Guia: Calibrar o mapa ilustrado no QGIS

Este guia usa o fluxo atual do **QGIS 3.40** para georreferenciar o mapa ilustrado do acampamento e depois atualizar este repositório.

## Onde fica a ferramenta no QGIS atual

No QGIS atual, a entrada principal fica em:

- `Layer > Georeferencer`

Se você estava procurando em `Raster > Georeferencer`, isso explica a confusão: a documentação atual mostra a ferramenta no menu `Layer`.

Referência oficial:

- QGIS User Guide 3.40, seção `11.3 Georeferencer`

## O que você precisa antes de começar

- A imagem do mapa ilustrado:
  - GeoTIFF fonte local, guardado fora do git ou em `map_assets/` local ignorado
  - PNG gerado atual em [`client/public/camp-mapa-georef.png`](/home/luandro/Dev/coolab/Acampatopia/client/public/camp-mapa-georef.png)
- Pelo menos **4 pontos reais** identificáveis tanto no desenho quanto no mundo real
- Coordenadas GPS desses pontos, de preferência coletadas no local com o celular após a precisão estabilizar

Pontos recomendados para este projeto:

- `Tenda Quintal`
- `Comedoria`
- `Tenda Café`
- `Tenda Casa`
- `Tenda Agrofloresta`
- `Entrada` se existir um ponto bem definido no desenho e no terreno

## Regra prática de qualidade

- Use **4 a 6 GCPs** (Ground Control Points)
- Espalhe os pontos pelos cantos e pelo centro do mapa
- Evite pontos muito próximos entre si
- Não use só pontos de uma mesma lateral

## Passo 1: abrir uma base de referência

Abra o QGIS e carregue no canvas principal alguma camada já georreferenciada para servir de referência.

Pelo manual oficial, essa referência pode ser:

- camada vetorial
- camada raster
- WMS

Para este caso, o ideal é uma base de satélite ou uma base bem nítida do terreno.

## Passo 2: abrir o Georeferencer

No menu principal:

- `Layer > Georeferencer`

Depois:

- clique em `Open raster`
- abra o seu GeoTIFF fonte local

## Passo 3: adicionar GCPs

No Georeferencer:

- clique em `Add GCP Point`
- clique em um ponto identificável no desenho
- na janela de coordenadas, escolha `From map canvas`
- no canvas principal do QGIS, clique no mesmo ponto real na camada de referência

Repita isso para todos os pontos.

O manual oficial diz que:

- o CRS é preenchido automaticamente quando você usa `From map canvas`
- os pontos podem ser salvos em arquivo `.points`
- 4 ou mais pontos produzem resultado melhor

## Passo 4: escolher a transformação

Abra:

- `Transformation settings`

Para este mapa, use esta ordem de tentativa:

### Opção recomendada inicial

- `Transformation type`: `Polynomial 1`

Por quê:

- é uma transformação afim
- aceita rotação, escala e shear
- precisa de pelo menos 3 GCPs
- tende a funcionar melhor para um mapa desenhado e escaneado do que `Linear` ou `Helmert`

### Quando testar outra opção

Se o mapa continuar com desvio visível em partes diferentes da área:

- teste `Thin Plate Spline (TPS)` apenas se você tiver muitos pontos bons

Observação importante do manual:

- `TPS` é mais agressivo e pode deformar áreas entre os pontos
- ele é útil para mapas deformados, danificados ou artisticamente distorcidos

### O que não usar aqui como primeira escolha

- `Linear`
  - só cria world file
  - não gira nem corrige bem este caso
- `Helmert`
  - melhor para imagem boa que só precisa de translação/escala/rotação
- `Polynomial 2/3`
  - exigem mais pontos e podem introduzir distorção excessiva

## Passo 5: escolher o resampling

Ainda em `Transformation settings`:

- `Resampling method`: `Cubic`

Se quiser preservar ao máximo os pixels originais:

- use `Nearest neighbour`

Recomendação prática para este mapa:

- `Cubic` para uma saída visual mais suave

## Passo 6: escolher o CRS de saída

Em `Transformation settings`:

- `Target CRS`: `EPSG:4326 - WGS 84`

Motivo:

- o app hoje trabalha com `lat/lng`
- isso reduz conversão manual na hora de atualizar a configuração

## Passo 7: escolher a saída

Ainda em `Transformation settings`:

- `Output raster`: salve como algo como `camp-mapa-georef.tif`
- marque `Load in project when done`
- marque `Save GCP Points`

Opcional:

- `Generate PDF report`

Isso é útil porque o relatório mostra:

- parâmetros usados
- RMS errors
- lista dos GCPs

## Passo 8: rodar

Clique em:

- `Start georeferencing`

O resultado deve abrir automaticamente no projeto se `Load in project when done` estiver marcado.

## Passo 9: validar o alinhamento

Faça uma checagem visual em todos os pontos:

- `Tenda Quintal`
- `Comedoria`
- `Tenda Café`
- `Tenda Casa`
- `Tenda Agrofloresta`

Se um lado do mapa encaixa e outro não:

- primeiro revise os GCPs
- depois teste `TPS` só se houver evidência de deformação real do desenho

## Como saber se ficou bom

Aceite o resultado quando:

- os pontos principais batem visualmente com a referência
- não existe desvio grosseiro entre centro e bordas
- os espaços oficiais fariam sentido para um usuário andando no local com GPS

## Como trazer isso para o repositório

Hoje o app usa configuração provisória em:

- [`shared/campMap.js`](/home/luandro/Dev/coolab/Acampatopia/shared/campMap.js)

E reexporta no client em:

- [`client/src/config/campMap.js`](/home/luandro/Dev/coolab/Acampatopia/client/src/config/campMap.js)

Os artefatos rastreados pelo repositório são apenas os gerados para runtime:

- [`client/public/camp-mapa-georef.tif`](/home/luandro/Dev/coolab/Acampatopia/client/public/camp-mapa-georef.tif)
- [`client/public/camp-mapa-georef.png`](/home/luandro/Dev/coolab/Acampatopia/client/public/camp-mapa-georef.png)
- [`client/public/camp-mapa-georef.points`](/home/luandro/Dev/coolab/Acampatopia/client/public/camp-mapa-georef.points)
- [`client/public/tiles`](/home/luandro/Dev/coolab/Acampatopia/client/public/tiles)

O GeoTIFF bruto usado como fonte não deve ser commitado.

Depois da calibração final, atualize:

1. `BOUNDS`
2. `OFFICIAL_SPACE_PIXELS`, se você refinou os pontos no desenho
3. `controlPoints`
4. `calibration`

Troque:

- `provisional-bounds-from-single-anchor`

Por algo como:

- `qgis-polynomial1-4gcps`

Ou regenere os artefatos do app via script, passando os caminhos locais explicitamente:

```bash
node scripts/update-map-assets.js \
  --tif /caminho/para/camp-mapa-georef.tif \
  --points /caminho/para/camp-mapa-georef.points \
  --tile-dir /caminho/para/tiles \
  --calibration qgis-polynomial1-4gcps
```

## Fluxo recomendado para este projeto

1. Coletar 4 a 6 coordenadas reais no terreno
2. Georreferenciar no QGIS com `Polynomial 1`
3. Validar visualmente
4. Exportar raster final
5. Atualizar [`shared/campMap.js`](/home/luandro/Dev/coolab/Acampatopia/shared/campMap.js)
6. Rodar build do client
7. Testar no local com GPS real

## Problemas comuns

### “Não acho o Georeferencer”

No QGIS atual:

- use `Layer > Georeferencer`

Se quiser deixar a janela embutida:

- `Settings > Configure Georeferencer`
- marque `Show Georeferencer window docked`

### “Só tenho 1 ponto”

Não finalize a calibração com 1 ponto.

Com um único ponto você só consegue um alinhamento aproximado e o mapa pode parecer correto em um ponto e errado no resto.

### “Os cantos ficaram puxados”

Isso geralmente indica um destes problemas:

- GCPs mal distribuídos
- clique impreciso em algum ponto
- transformação inadequada

Corrija nessa ordem:

1. revisar GCPs
2. adicionar mais pontos
3. só então testar `TPS`

## Fontes

- QGIS User Guide 3.40, `11.3 Georeferencer`:
  - https://docs.qgis.org/3.40/en/docs/user_manual/managing_data_source/georeferencer.html
- QGIS User Guide index 3.40:
  - https://docs.qgis.org/3.40/en/docs/user_manual/index.html
