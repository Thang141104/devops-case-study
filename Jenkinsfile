pipeline {
  agent { label 'docker' }
  options {
    timeout(time: 15, unit: 'MINUTES')
    disableConcurrentBuilds()
  }
  parameters {
    booleanParam(name: 'BAD_DEPLOY', defaultValue: false, description: 'Demo rollback')
  }
  environment {
    IMAGE = "localhost:5001/demo-app:${BUILD_NUMBER}"
  }
  stages {
    stage('Build') {
      steps { dir('app') { sh 'npm ci' } }
    }
    stage('Quality') {
      parallel {
        stage('Unit Test') {
          steps { dir('app') { sh 'node --test --test-reporter=junit --test-reporter-destination=junit.xml' } }
          post { always { junit 'app/junit.xml' } }
        }
        stage('Syntax Check') {
          steps { dir('app') { sh 'node --check server.js' } }
        }
      }
    }
    stage('Docker Build') {
      steps { sh 'docker build --build-arg APP_VERSION=$BUILD_NUMBER -t $IMAGE app' }
    }
    stage('Image Push') {
      steps { retry(3) { sh 'docker push $IMAGE' } }
    }
    stage('Deploy') {
      steps {
        withCredentials([file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG')]) {
          sh '''
            TARGET="$IMAGE"
            if [ "$BAD_DEPLOY" = "true" ]; then TARGET="$IMAGE-missing"; fi
            kubectl apply -f k8s/configmap.yaml -f k8s/service.yaml
            sed "s|image: .*|image: $TARGET|" k8s/deployment.yaml | kubectl apply -f -
            if ! kubectl rollout status deployment/demo-app --timeout=90s; then
              echo "Rollout failed, rolling back"
              kubectl rollout undo deployment/demo-app
              kubectl rollout status deployment/demo-app --timeout=90s
              exit 1
            fi
          '''
        }
      }
    }
  }
  post {
    failure { echo "Pipeline failed: ${env.JOB_NAME} #${env.BUILD_NUMBER}" }
  }
}
