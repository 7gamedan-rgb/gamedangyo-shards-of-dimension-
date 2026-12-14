# 겜단교: 차원의 파편 — 실제 프레임 애니메이션 수정본

이 버전은 캐릭터 전체 이미지를 흔드는 대신 서로 다른 스프라이트 프레임을 순서대로 잘라 그립니다.

## 플레이어 모션
- IDLE 6프레임
- WALK 8프레임
- RUN 8프레임
- JUMP 8프레임
- ATTACK 6프레임

프레임은 `assets/player_atlas.png` 한 파일에 묶여 ZIP에 포함됩니다. 브레스 GIF도 `assets/breath.gif`로 포함됩니다.

## GitHub Pages 적용
1. ZIP 압축을 풉니다.
2. `index.html`, `game.js`, `style.css`, `assets` 폴더를 저장소 최상위(root)에 업로드합니다.
3. 기존 파일을 덮어씁니다. `assets/player_atlas.png`와 `assets/breath.gif`가 있어야 합니다.
4. 배포 후 Ctrl+F5로 강력 새로고침합니다.

## 조작
- A/D 또는 방향키: 걷기
- Shift + A/D: 달리기
- W 또는 Space: 점프
- S: 숙이기
- 마우스 왼쪽 클릭 / 모바일 공격 버튼: 공격

브레스 피해는 공격 범위 안에서 점프/숙이기를 하지 않을 때 초당 30입니다. 보스 이미지는 기존 공개 저장소의 `assets/boss.png`를 불러옵니다.
