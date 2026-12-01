// GUANTE VR - Arduino + 2 sensores HC-SR04 + 5 motores de vibración
// Versión integrada con DIAGNOS (compatible con la versión original del guante).
// Motores conectados a través de MOSFET/transistores y fuente adecuada.
//
// Comandos seriales (9600 baudios, uno por línea):
//   JUEGO              sensores controlan los motores por distancia y se reporta "izquierdo"/"derecho" (original)
//   LIBRE_ON           los cinco motores encendidos sin depender de los sensores (original)
//   LIBRE_OFF          motores apagados, sensores ignorados (original)
//   HAPTICO            NUEVO: motores apagados salvo pulsos; los sensores se reportan ("izquierdo"/"derecho")
//                      para usarlos como botones en DIAGNOS (izquierdo = armar, derecho = desarmar)
//   PULSO,ms,int       NUEVO: vibración corta de "ms" milisegundos con intensidad 0-255 (en cualquier modo)
//   PULSO_MOTORES,n,...,ms,int  NUEVO: pulso solo en los motores indicados (1-5). Ej: PULSO_MOTORES,3,5,140,255
//   PING               NUEVO: responde "PONG,GUANTE_VR,2" (la app sabe que el programa es la versión nueva)

const int trig1 = 13;
const int echo1 = 12;
const int trig2 = 11;
const int echo2 = 8;

const int motorPins[5] = {3, 5, 6, 9, 10};

bool modoLibre = false;
bool vibracionLibre = false;
bool modoHaptico = false;
unsigned long ultimoIzquierdo = 0;
unsigned long ultimoDerecho = 0;
const unsigned long intervaloMensaje = 450;

unsigned long finPulso = 0;     // hasta cuándo dura el pulso actual
int intensidadPulso = 0;
uint8_t mascaPulso = 0x1F;  // motores que vibran con el pulso (bit 0 = motor 1 ... bit 4 = motor 5)

float leerDistancia(int trigPin, int echoPin) {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  long duracion = pulseIn(echoPin, HIGH, 30000);
  if (duracion == 0) return 999;
  return duracion * 0.0343 / 2.0;
}

void establecerMotores(int intensidad) {
  // un pulso activo se suma a lo que pida el modo (gana la intensidad mayor), solo en los motores de la máscara
  bool pulsoActivo = millis() < finPulso;
  for (int i = 0; i < 5; i++) {
    int v = intensidad;
    if (pulsoActivo && (mascaPulso & (1 << i)) && intensidadPulso > v) v = intensidadPulso;
    analogWrite(motorPins[i], v);
  }
}

void revisarComandos() {
  while (Serial.available() > 0) {
    String comando = Serial.readStringUntil('\n');
    comando.trim();

    if (comando == "LIBRE_ON") {
      modoLibre = true; modoHaptico = false;
      vibracionLibre = true;
      establecerMotores(255);
      Serial.println("MOTORES_ACTIVOS");
    } else if (comando == "LIBRE_OFF") {
      modoLibre = true; modoHaptico = false;
      vibracionLibre = false;
      establecerMotores(0);
      Serial.println("MOTORES_APAGADOS");
    } else if (comando == "JUEGO") {
      modoLibre = false; modoHaptico = false;
      vibracionLibre = false;
      establecerMotores(0);
      Serial.println("MODO_JUEGO");
    } else if (comando == "HAPTICO") {
      modoLibre = false; modoHaptico = true;
      vibracionLibre = false;
      establecerMotores(0);
      Serial.println("MODO_HAPTICO");
    } else if (comando.startsWith("PULSO_MOTORES,")) {
      // PULSO_MOTORES,n1,n2,...,ms,intensidad  (n = motor 1 a 5)
      long valores[8]; int cuenta = 0;
      String resto = comando.substring(14);
      while (resto.length() > 0 && cuenta < 8) {
        int c = resto.indexOf(',');
        String token = (c >= 0) ? resto.substring(0, c) : resto;
        valores[cuenta++] = token.toInt();
        resto = (c >= 0) ? resto.substring(c + 1) : "";
      }
      if (cuenta >= 3) {
        uint8_t mascara = 0;
        for (int k = 0; k < cuenta - 2; k++) {
          if (valores[k] >= 1 && valores[k] <= 5) mascara |= (1 << (valores[k] - 1));
        }
        long ms = constrain(valores[cuenta - 2], 20, 2000);
        int inten = constrain((int)valores[cuenta - 1], 0, 255);
        mascaPulso = mascara; finPulso = millis() + ms; intensidadPulso = inten;
        establecerMotores(0);
      }
    } else if (comando.startsWith("PULSO")) {
      // PULSO,ms,intensidad (todos los motores)
      int a = comando.indexOf(','), b = comando.indexOf(',', a + 1);
      long ms = a > 0 ? comando.substring(a + 1, b > 0 ? b : comando.length()).toInt() : 150;
      int inten = b > 0 ? comando.substring(b + 1).toInt() : 200;
      ms = constrain(ms, 20, 2000); inten = constrain(inten, 0, 255);
      mascaPulso = 0x1F; finPulso = millis() + ms; intensidadPulso = inten;
      establecerMotores(0);
    } else if (comando == "PING") {
      Serial.println("PONG,GUANTE_VR,2");
    }
  }
}

void setup() {
  Serial.begin(9600);
  Serial.setTimeout(20);

  pinMode(trig1, OUTPUT);
  pinMode(echo1, INPUT);
  pinMode(trig2, OUTPUT);
  pinMode(echo2, INPUT);

  for (int i = 0; i < 5; i++) {
    pinMode(motorPins[i], OUTPUT);
    analogWrite(motorPins[i], 0);
  }

  Serial.println("Sistema Guante VR iniciado");
}

void loop() {
  revisarComandos();

  // En vibración libre los sensores no controlan los motores.
  if (modoLibre) {
    establecerMotores(vibracionLibre ? 255 : 0);
    delay(10);
    return;
  }

  float distancia1 = leerDistancia(trig1, echo1);
  revisarComandos();            // atiende pulsos rápido aunque la lectura de sensores tarde
  delay(20);
  float distancia2 = leerDistancia(trig2, echo2);

  float minima = min(distancia1, distancia2);
  int intensidad = 0;

  // En modo háptico (DIAGNOS) los motores solo vibran con los pulsos
  if (!modoHaptico) {
    if (minima <= 10) intensidad = 255;
    else if (minima <= 25) intensidad = 180;
    else if (minima <= 50) intensidad = 100;
  }

  establecerMotores(intensidad);

  unsigned long ahora = millis();

  if (distancia1 < 15 && ahora - ultimoIzquierdo >= intervaloMensaje) {
    Serial.println("izquierdo");
    ultimoIzquierdo = ahora;
  }

  if (distancia2 < 15 && ahora - ultimoDerecho >= intervaloMensaje) {
    Serial.println("derecho");
    ultimoDerecho = ahora;
  }

  delay(30);
}
