# KMS 快樂小鎮 그림 파일

- `src/` : 받은 원본 그림(투명 배경). 원본은 그대로 둔다.
- `soften.py 원본.png 결과.png` : 벡터 느낌 그림을 그림책 느낌으로 (검은 테두리 옅게, 따뜻한 색, 종이 결).
- `cut.py 그림.png 줄수 이름1 이름2 ... --out kitchen/img --h 240` : 한 장에 있는 그림을 왼쪽 위부터 하나씩 잘라 webp로 저장.
- `fixlight.py` : 신호등 그림에서 빨강·노랑 불을 꺼진 것처럼.
- 앱은 `kitchen/img/<이름>.webp` 가 있으면 그 그림을, 없으면 코드 그림을 쓴다. 이름은 animalSVG(곰 bear…), goodsSVG(apple…), dishSVG(dtea…), vehSVG(veh_car…) 등과 같다.
