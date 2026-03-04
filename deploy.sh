#!/bin/bash

# ==========================================
# GCP VM 자동 배포 스크립트
# ==========================================

# 1. 아래 두 변수를 본인의 GCP 환경에 맞게 수정하세요.
INSTANCE_NAME="survey-platform-vm"
ZONE="asia-northeast3-a"

echo "📦 1. 소스코드를 압축합니다 (node_modules 등 제외)..."
tar -czvf deploy.tar.gz \
  --exclude="node_modules" \
  --exclude=".next" \
  --exclude="dist" \
  --exclude=".git" \
  --exclude="deploy.tar.gz" \
  -C .. survey-platform

echo "🚀 2. 압축 파일을 GCP VM 인스턴스로 전송합니다..."
gcloud compute scp deploy.tar.gz $INSTANCE_NAME:~/deploy.tar.gz --zone=$ZONE

echo "🔨 3. VM에서 도커 설치 확인 및 실행을 시작합니다..."
gcloud compute ssh $INSTANCE_NAME --zone=$ZONE --command="
  # 도커가 설치되어 있는지 확인하고, 없으면 자동 설치
  if ! command -v docker &> /dev/null; then
    echo '🐳 도커(Docker)가 설치되어 있지 않습니다. 자동 설치를 진행합니다 (약 1~2분 소요)...'
    sudo apt-get update
    sudo apt-get install -y ca-certificates curl gnupg docker-compose
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    echo \"deb [arch=\$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \$(. /etc/os-release && echo \"\$VERSION_CODENAME\") stable\" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt-get update
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    echo '✅ 도커 설치 완료!'
  fi

  # 폴더가 없으면 생성하고 압축 풀기
  mkdir -p ~/survey-platform
  tar -xzvf ~/deploy.tar.gz -C ~/ > /dev/null
  
  cd ~/survey-platform
  
  echo '🚀 서버 빌드 및 백그라운드 실행을 시작합니다 (최초 실행시 수 분 소요)...'
  # 기존 도커 컨테이너 중지 및 새 이미지 빌드 후 백그라운드 실행
  sudo docker compose down
  sudo docker compose up --build -d
  
  # 불필요한 이미지 정리 (선택사항)
  sudo docker image prune -f
"

echo "🧹 4. 로컬 임시 압축 파일을 삭제합니다..."
rm deploy.tar.gz

echo "✅ 배포가 성공적으로 완료되었습니다!"
echo "웹브라우저에서 IP 주소로 접속해보세요 (빌드 중이라면 약 1~2분 뒤 접속됩니다)."

