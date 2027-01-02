# YouTube Android 설명 시트, 플레이어 설정 및 미니 플레이어

Android 13의 YouTube 21.51.370에서 확인한 안내입니다.

## 프리롤 광고 및 플레이어 밀바
- 동영상 재생은 본 영상이 로드되기 전에 건너뛸 수 있는 프리롤 광고 한두 개로 시작할 수 있습니다.
- "Skip ad"가 나타나면 두 개의 겹치는 접근성 노드(`skip_ad_button_container`와 `modern_skip_ad_icon`)가 건너뛰기 버튼 영역을 공유하고, 바깥쪽 래퍼 노드 두 개는 "Skip"으로 표시됩니다. 조건 없는 "Skip ad" 선택자는 모호한 일치로 실패합니다. 인덱스로 첫 번째 항목을 탭하거나 현재 시퀀스 번호의 스냅샷 참조(ref)로 탭한 뒤 재생이 본 영상으로 넘어갔는지 다시 확인합니다(턴 사이에 광고가 자동으로 끝날 수 있습니다).
- 접근성 도우미가 활성화된 기기에서는 YouTube 하단에 "Turn on accessibility controls for the video player?" 밀바가 "Dismiss"와 "SETTINGS" 버튼과 함께 표시될 수 있습니다. 플레이어 설정을 바꾸지 않도록 "Dismiss"를 탭합니다.

## 설명 시트 펼치기 및 읽기
- 플레이어 페이지에서는 제목, @handle, 요약 통계 줄(`114K views  4K likes  7mo ago  more`), 접힌 Comments 카드가 접근성 트리에서 이름 없는 뷰 노드로 나타날 수 있습니다. 메타데이터 줄의 "more"가 트리에 보이지 않으면 스크린샷을 찍어 위치를 확인한 뒤 탭합니다.
- 펼친 설명 시트 안에서는 축약된 하위 텍스트 노드 대신 통계 블록의 접근성 설명에서 정확한 값을 읽습니다.
  - Likes: 예: `4,022 likes`
  - Views: 예: `114,068 views`
  - Upload date: 예: `May 8, 2026` (하위 텍스트 노드에는 `May 8`만 표시될 수 있습니다)
  - 애니메이션 도중 하위 텍스트 노드는 접근성 설명 및 안정화된 스크린샷과 다른 이전 축약 수치를 잠시 보여 줄 수 있습니다. 숫자가 다르면 스크린샷으로 확인합니다.

## 고정 푸터 가림 함정 (Chapters 및 Show transcript)
- 설명 시트는 화면 하단에 "Summarize the video" 알약 버튼이 들어 있는 고정 푸터(`com.google.android.youtube:id/footer`)를 고정 표시합니다.
- "Chapters"와 "Show transcript" 같은 항목은 이 고정 푸터 뒤에 가려진 상태에서도 접근성 트리에 나타납니다. 가려진 상태에서 선택자로 탭하면 성공으로 보고되지만 실제로는 "Summarize the video"가 눌려 "Ask about this video" 패널이 열립니다.
- "Chapters"나 "Show transcript"를 탭하기 전에 해당 요소의 세로 영역이 푸터 위에 깔끔하게 자리 잡을 때까지 시트를 위로 스크롤합니다(또는 스크린샷으로 "Summarize the video" 위에 있는지 시각적으로 확인합니다).
- 본문 안의 "Chapters" 미리보기 캐러셀은 현재 재생 중인 챕터로 자동 스크롤됩니다. 처음부터 전체 챕터 목록을 보려면 푸터 위의 "Chapters" 제목을 탭합니다.
- 설명 시트(또는 실수로 열린 "Ask about this video" 패널)는 시트 오른쪽 상단의 "Close" 버튼으로 닫습니다. "Chapters" 하위 시트를 열었다면 "Close"를 한 번 탭할 때 상위 설명 시트로 먼저 돌아가므로, 재생을 멈추지 않고 동영상 플레이어로 돌아가려면 "Close"를 한 번 더 탭합니다.

## 자동 숨김 플레이어 컨트롤 및 Settings 시트
- 플레이어 컨트롤은 재생 중 약 2초에서 3초가 지나면 자동으로 숨겨집니다.
- 명령마다 몇 초의 시작 오버헤드가 추가되는 콜드 CLI 호출(웜 데몬을 켠 상태에서도 매 턴 `npx`로 실행하는 경우 등)은 호출당 약 3.5초에서 4.5초가 걸려 컨트롤이 숨겨지기 전에 오버레이를 안정적으로 잡지 못합니다. `tap`과 후속 `tap` 또는 `snapshot`이 자동 숨김 시간 안에 끝나도록 웜 로컬 데몬과 함께 전역 설치된 `phone` 바이너리를 사용합니다.
- 미디어 일시정지나 재생/일시정지 하드웨어 키를 보내도 성공으로 보고되면서 YouTube 재생이 멈추지 않을 수 있습니다. 상단 동영상 영역을 직접 탭해 오버레이가 실제로 표시됐는지("Autoplay is on", "Captions", "Pause video" 존재 여부) 확인한 뒤 즉시 톱니바퀴 아이콘을 탭합니다.
- 플레이어 설정 톱니바퀴 아이콘의 라벨은 `"Settings"`가 아니라 `"More options"`입니다. 컨트롤이 숨겨진 상태에서 첫 번째 `"More options"` 항목을 무턱대고 탭하지 않습니다. 동영상 아래의 인라인 Sponsored 카드에도 `"More options"` 라벨이 있어 플레이어 설정 대신 "My Ad Center"가 열립니다. 표시된 오버레이에서는 `"Autoplay is on"`(스위치), `"Captions"`, `"Pause video"`, `"Enter fullscreen"`이 인접 컨트롤로 나타납니다.
- Settings 하단 시트(`com.google.android.youtube:id/design_bottom_sheet`) 안에서는 라벨을 그대로 읽습니다.
  - `Quality ...` (예: `Quality Auto (720p)`)
  - `Playback speed ...` (예: `Playback speed 1x`)
  - `Captions` (꺼져 있거나 선택되지 않은 경우 뒤에 상태 문자열이 붙지 않음)
  - `Lock screen`, `On-the-go` (`Premium` 표시), `More`
- 이 하단 시트에는 "Close" 버튼이 없고 드래그 핸들과 `touch_outside`만 있습니다. 재생 기본값을 바꾸지 않고 Back으로 닫습니다.

## 미니 플레이어
- 상단 동영상 플레이어 영역을 아래로 스와이프해(예: 상단 중앙에서 화면 하단 절반 쪽으로) 동영상을 미니 플레이어로 축소합니다.
- `"Minimized player"`, `"Pause video"`(또는 `"Play video"`), `"Close minimized player"`가 보이는지 확인해 미니 플레이어 활성 상태를 검증합니다.
- `"Close minimized player"`를 탭해 미니 플레이어를 닫고 아래의 탐색 또는 검색 화면으로 돌아갑니다.
