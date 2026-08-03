// app/index.js - WITH COUNTDOWN TIMER
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Easing,
    Image,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";

// Only import Audio on native platforms
let Audio;
if (Platform.OS !== "web") {
  Audio = require("expo-av").Audio;
}

const { width, height } = Dimensions.get("window");

export default function Index() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alarmTime, setAlarmTime] = useState(null);
  const [isAlarmSet, setIsAlarmSet] = useState(false);
  const [isAlarmRinging, setIsAlarmRinging] = useState(false);
  const [sound, setSound] = useState(null);
  const [webAudio, setWebAudio] = useState(null);
  const [alarmTriggered, setAlarmTriggered] = useState(false);
  const [debugLog, setDebugLog] = useState("Ready");
  const [soundSource, setSoundSource] = useState("none");
  const [countdown, setCountdown] = useState(0);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const moveAnim = useRef(new Animated.Value(0)).current;

  const dogImage = "https://media.giphy.com/media/3o7aTskHEUdgCQAXde/giphy.gif";

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      // Update countdown
      if (isAlarmSet && alarmTime && !isAlarmRinging) {
        const diff = Math.floor((new Date(alarmTime) - now) / 1000);
        setCountdown(diff > 0 ? diff : 0);
      }

      checkAlarm(now);
    }, 1000);

    loadSound();

    return () => {
      clearInterval(timer);
      if (sound) {
        sound.unloadAsync();
      }
      if (webAudio) {
        webAudio.pause();
        webAudio.currentTime = 0;
      }
    };
  }, [isAlarmSet, alarmTime]);

  useEffect(() => {
    if (isAlarmRinging) {
      startAlarmAnimation();
    } else {
      stopAlarmAnimation();
    }
  }, [isAlarmRinging]);

  const loadSound = () => {
    try {
      if (Platform.OS === "web") {
        const audio = new window.Audio("/alarm.mp3");
        audio.loop = true;
        audio.preload = "auto";
        audio.volume = 1.0;

        audio.oncanplaythrough = () => {
          console.log("✅ Audio loaded from: /alarm.mp3");
          setDebugLog("✅ Audio ready!");
          setSoundSource("web");
          setWebAudio(audio);
        };

        audio.onerror = () => {
          console.log("❌ Failed to load audio");
          setDebugLog("❌ Audio failed - visual only");
        };

        audio.load();
        return;
      }

      // For native
      if (Audio) {
        Audio.Sound.createAsync(require("../assets/alarm.mp3"), {
          shouldPlay: false,
          isLooping: true,
        })
          .then(({ sound }) => {
            setSound(sound);
            setDebugLog("✅ Native audio loaded");
            setSoundSource("native");
          })
          .catch((err) => {
            console.log("Native audio error:", err);
            setDebugLog("❌ Native audio error");
          });
      }
    } catch (error) {
      console.log("Error loading sound:", error);
      setDebugLog("❌ Error loading sound");
    }
  };

  const playSound = async () => {
    try {
      if (Platform.OS === "web" && webAudio) {
        webAudio.currentTime = 0;
        const playPromise = webAudio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              console.log("✅ Sound playing!");
              setDebugLog("🔊 Sound is playing!");
            })
            .catch((error) => {
              console.log("❌ Play error:", error);
              setDebugLog("❌ Play error - visual alarm only");
            });
        }
      } else if (sound) {
        await sound.replayAsync();
        console.log("✅ Native sound playing");
        setDebugLog("🔊 Native sound playing");
      }
    } catch (error) {
      console.log("Error playing sound:", error);
      setDebugLog("❌ Play error - visual alarm only");
    }
  };

  const stopSound = async () => {
    try {
      if (Platform.OS === "web" && webAudio) {
        webAudio.pause();
        webAudio.currentTime = 0;
        console.log("Sound stopped");
        setDebugLog("🔇 Sound stopped");
      } else if (sound) {
        await sound.stopAsync();
        console.log("Sound stopped");
        setDebugLog("🔇 Sound stopped");
      }
    } catch (error) {
      console.log("Error stopping sound:", error);
    }
  };

  const startAlarmAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(rotateAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.3,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(moveAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(moveAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  };

  const stopAlarmAnimation = () => {
    rotateAnim.stopAnimation();
    scaleAnim.stopAnimation();
    opacityAnim.stopAnimation();
    moveAnim.stopAnimation();
    rotateAnim.setValue(0);
    scaleAnim.setValue(1);
    opacityAnim.setValue(1);
    moveAnim.setValue(0);
  };

  const checkAlarm = (now) => {
    if (!alarmTime || !isAlarmSet || isAlarmRinging || alarmTriggered) {
      return;
    }

    const alarm = new Date(alarmTime);

    // Calculate time difference in seconds
    const diff = Math.floor((alarm - now) / 1000);

    // Log when countdown reaches 5, 3, 1 seconds
    if (diff <= 5 && diff > 0 && diff === Math.floor(diff)) {
      console.log(`⏰ Alarm in ${diff} seconds...`);
    }

    // Check if alarm time has been reached or passed
    if (now.getTime() >= alarm.getTime()) {
      console.log("🎯 ALARM TRIGGERED!");
      triggerAlarm();
    }
  };

  const triggerAlarm = async () => {
    console.log("🔔 Triggering alarm...");
    setAlarmTriggered(true);
    setIsAlarmRinging(true);
    setCountdown(0);
    setDebugLog("🔔 ALARM TRIGGERED!");
    await playSound();

    if (Platform.OS !== "web") {
      Vibration.vibrate([1000, 1000, 1000], true);
    }

    Alert.alert("⏰ ALARM!", "Time to wake up!");
  };

  const stopAlarm = async () => {
    console.log("🛑 Stopping alarm...");
    setIsAlarmRinging(false);
    setIsAlarmSet(false);
    setAlarmTime(null);
    setAlarmTriggered(false);
    setCountdown(0);
    setDebugLog("✅ Alarm stopped");
    await stopSound();
    if (Platform.OS !== "web") {
      Vibration.cancel();
    }
  };

  const setAlarm = () => {
    const newAlarm = new Date(currentTime);
    newAlarm.setSeconds(newAlarm.getSeconds() + 10);
    setAlarmTime(newAlarm);
    setIsAlarmSet(true);
    setAlarmTriggered(false);
    setCountdown(10);

    const timeString = newAlarm.toLocaleTimeString();
    const currentString = currentTime.toLocaleTimeString();
    alert(`⏰ Alarm set for ${timeString}`);
    console.log(`⏰ Alarm set for: ${timeString}`);
    console.log(`🕐 Current time: ${currentString}`);
    setDebugLog(`⏰ Alarm set for ${timeString}`);
  };

  // MANUAL TRIGGER - For testing
  const forceAlarm = async () => {
    console.log("💥 FORCE ALARM TRIGGERED!");
    setAlarmTriggered(true);
    setIsAlarmRinging(true);
    setDebugLog("💥 FORCE ALARM!");
    await playSound();
    Alert.alert("⏰ FORCE ALARM!", "Manual trigger!");
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const moveInterpolate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["-50px", "50px"],
  });

  return (
    <View style={styles.container}>
      <View style={styles.timeContainer}>
        <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
        {alarmTime && isAlarmSet && (
          <Text style={styles.alarmSetText}>
            ⏰ Alarm: {formatTime(alarmTime)}
          </Text>
        )}
        {isAlarmSet && !isAlarmRinging && countdown > 0 && (
          <Text style={styles.countdownText}>⏱️ {countdown}s</Text>
        )}
        {!isAlarmSet && !isAlarmRinging && (
          <Text style={styles.alarmStatusText}>No alarm set</Text>
        )}
      </View>

      {/* Debug Status */}
      <View style={styles.debugContainer}>
        <Text style={styles.debugText}>📱 {debugLog}</Text>
        <Text style={[styles.debugText, { fontSize: 12, color: "#95a5a6" }]}>
          Sound:{" "}
          {soundSource === "web"
            ? "✅ Web"
            : soundSource === "native"
              ? "✅ Native"
              : "⚠️ None"}
          {isAlarmSet && " | 🔔 Alarm ACTIVE"}
          {isAlarmRinging && " | 🔴 RINGING!"}
        </Text>
      </View>

      <Animated.View
        style={[
          styles.dogContainer,
          {
            transform: [
              { rotate: rotateInterpolate },
              { scale: scaleAnim },
              { translateX: moveInterpolate },
            ],
            opacity: isAlarmRinging ? opacityAnim : 1,
          },
        ]}
      >
        <Image
          source={{ uri: dogImage }}
          style={[styles.dogImage, isAlarmRinging && styles.dogImageRinging]}
          resizeMode="contain"
        />
      </Animated.View>

      {isAlarmRinging && (
        <View style={styles.alarmRingingContainer}>
          <Text style={styles.alarmRingingText}>🔔 ALARM RINGING! 🔔</Text>
          <Text style={styles.alarmSubText}>🐕 Dog is dancing!</Text>
        </View>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.setButton]}
          onPress={setAlarm}
          disabled={isAlarmRinging}
        >
          <Text style={styles.buttonText}>⏰ Set Alarm (10s)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.stopButton]}
          onPress={stopAlarm}
          disabled={!isAlarmRinging && !isAlarmSet}
        >
          <Text style={styles.buttonText}>🛑 Stop Alarm</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={() => {
            setIsAlarmSet(false);
            setAlarmTime(null);
            setAlarmTriggered(false);
            setCountdown(0);
            setDebugLog("🗑️ Alarm cleared");
            if (isAlarmRinging) stopAlarm();
          }}
        >
          <Text style={styles.buttonText}>🗑️ Clear</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: "#f39c12" }]}
          onPress={playSound}
        >
          <Text style={styles.buttonText}>🔊 Test Sound</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: "#e74c3c" }]}
          onPress={forceAlarm}
        >
          <Text style={styles.buttonText}>💥 Force Alarm</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.instructions}>
        <Text style={styles.instructionText}>
          Press "Set Alarm" - alarm in 10 seconds
        </Text>
        <Text style={styles.instructionText}>Watch the countdown timer!</Text>
        <Text
          style={[styles.instructionText, { color: "#2ecc71", marginTop: 5 }]}
        >
          ✅ Sound is working! (
          {soundSource === "web" ? "alarm.mp3 loaded" : "using fallback"})
        </Text>
        <Text
          style={[
            styles.instructionText,
            { color: "#3498db", marginTop: 5, fontSize: 12 },
          ]}
        >
          Debug: Check console for "Alarm in X seconds..." logs
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a2e",
    alignItems: "center",
    justifyContent: "space-around",
    padding: 20,
  },
  timeContainer: {
    alignItems: "center",
    marginTop: 30,
  },
  timeText: {
    fontSize: Math.min(width * 0.15, 80),
    fontWeight: "bold",
    color: "#00d2ff",
  },
  alarmSetText: {
    fontSize: Math.min(width * 0.05, 24),
    color: "#ff6b6b",
    marginTop: 10,
  },
  countdownText: {
    fontSize: Math.min(width * 0.08, 40),
    color: "#f1c40f",
    marginTop: 10,
    fontWeight: "bold",
  },
  alarmStatusText: {
    fontSize: Math.min(width * 0.04, 18),
    color: "#95a5a6",
    marginTop: 10,
  },
  debugContainer: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    marginVertical: 5,
    alignItems: "center",
    width: "90%",
  },
  debugText: {
    color: "#f1c40f",
    fontSize: 14,
    fontFamily: Platform.OS === "web" ? "monospace" : "monospace",
  },
  dogContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: Math.min(width * 0.6, 300),
    height: Math.min(width * 0.6, 300),
  },
  dogImage: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  dogImageRinging: {
    borderWidth: 4,
    borderColor: "#ff6b6b",
  },
  alarmRingingContainer: {
    backgroundColor: "#ff4757",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    marginVertical: 10,
    alignItems: "center",
  },
  alarmRingingText: {
    fontSize: Math.min(width * 0.06, 28),
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
  },
  alarmSubText: {
    fontSize: Math.min(width * 0.04, 18),
    color: "white",
    marginTop: 5,
  },
  buttonContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 20,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: Math.min(width * 0.25, 120),
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  setButton: {
    backgroundColor: "#2ecc71",
  },
  stopButton: {
    backgroundColor: "#e74c3c",
  },
  clearButton: {
    backgroundColor: "#95a5a6",
  },
  buttonText: {
    color: "white",
    fontSize: Math.min(width * 0.04, 18),
    fontWeight: "bold",
  },
  instructions: {
    marginTop: 20,
    padding: 15,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 10,
    alignItems: "center",
  },
  instructionText: {
    color: "#bdc3c7",
    fontSize: Math.min(width * 0.035, 16),
    marginVertical: 3,
    textAlign: "center",
  },
});
