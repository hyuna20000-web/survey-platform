# 설문조사 플랫폼 GCP 배포 가이드

이 문서는 프로젝트를 Google Cloud Platform(GCP) Compute Engine을 활용하여 배포하는 가장 쉽고 빠른 방법을 설명합니다. 이미 `docker-compose` 설정이 프로덕션 환경에 맞게(프론트엔드, 백엔드, DB 통합) 구성되어 있습니다.

---

## 1. GCP Compute Engine (VM) 인스턴스 생성

1. [Google Cloud Console](https://console.cloud.google.com/)에 접속하여 로그인합니다.
2. 좌측 메뉴에서 **[Compute Engine] -> [VM 인스턴스]** 로 이동합니다.
3. **[인스턴스 만들기]**를 클릭합니다.
   - **이름**: `survey-platform-vm` (자유롭게 지정)
   - **리전**: `asia-northeast3 (서울)` (또는 서비스할 주요 국가 리전)
   - **머신 구성**: 초기에는 `e2-micro` 또는 `e2-small` 도 충분합니다.
   - **부팅 디스크**: `Ubuntu 22.04 LTS` 또는 `Debian 12`
   - **방화벽 (매우 중요)**: **HTTP 트래픽 허용**, **HTTPS 트래픽 허용** 두 가지를 모두 체크합니다.
4. 생성을 완료하고, 할당된 **외부 IP 주소**를 확인합니다.

---

## 2. 서버 접속 및 초기 설정 (Docker 설치)

1. GCP 콘솔의 VM 인스턴스 목록에서 **[SSH]** 버튼을 눌러 터미널을 엽니다.
2. 아래 명령어를 차례대로 복사 & 붙여넣기 하여 Docker와 Docker Compose를 설치합니다.

```bash
# 시스템 업데이트
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg

# Docker 설치
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch="$(dpkg --print-architecture)" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  "$(. /etc/os-release && echo "$VERSION_CODENAME")" stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin docker-compose

# 권한 설정 (선택사항, sudo 없이 docker 명령 사용)
sudo usermod -aG docker $USER
newgrp docker
```

---

## 3. 소스코드 업로드 및 배포

### 옵션 A: Git을 이용해 가져오기 (권장)
GitHub/GitLab에 코드를 올린 뒤 VM에서 `git clone` 하는 방식입니다.
```bash
git clone https://github.com/내계정/survey-platform.git
cd survey-platform
```

### 옵션 B: 로컬에서 압축해서 올리기
로컬 PC에서 프로젝트 폴더를 `survey-platform.zip` 으로 압축한 뒤, GCP SSH 창 우측 상단의 톱니바퀴 아이콘 -> **[파일 업로드]** 를 통해 서버로 전송합니다.
```bash
unzip survey-platform.zip
cd survey-platform
```

---

## 4. 서버 실행하기 (Docker Compose)

프로젝트 폴더(`.env` 파일과 `docker-compose.yml`이 있는 곳)로 이동한 뒤, 아래 명령어를 실행합니다.

```bash
# 최초 실행 시, 이미지를 빌드하고 백그라운드(-d)로 실행합니다.
sudo docker compose up --build -d
```

이 명령어는 다음 세 가지를 자동으로 구성합니다:
1. **MySQL 데이터베이스** (3306 포트)
2. **Backend 서버** (Node.js/Express, 3001 포트) - DB 스키마 자동 동기화 포함
3. **Frontend 서버** (Next.js, 80 포트) - 빌드 후 최적화된 상태로 서비스

명령어가 완료되면 `docker ps` 명령어를 통해 세 개의 컨테이너가 정상 동작 중인지 확인할 수 있습니다.

---

## 5. 배포 완료 및 접속

이제 브라우저 주소창에 GCP에서 할당받은 **외부 IP 주소**를 입력하시면 서비스에 접속할 수 있습니다!
(포트번호 3000번 없이 바로 접속 가능합니다. 예: `http://34.123.45.67`)

### (참고) 파일 업로드 디렉토리 권한
사용자가 올린 이미지나 음악 등은 서버의 `survey-platform/uploads` 폴더에 저장됩니다. 만약 이미지 업로드 시 권한 오류가 발생한다면 서버에서 아래 명령을 실행해주세요.
```bash
sudo chmod -R 777 uploads/