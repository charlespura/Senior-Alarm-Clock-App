import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  AppState,
  Dimensions,
  Easing,
  FlatList,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";

// Only import Audio on native platforms
let Audio;
let InterruptionModeIOS;
let InterruptionModeAndroid;
if (Platform.OS !== "web") {
  const ExpoAV = require("expo-av");
  Audio = ExpoAV.Audio;
  InterruptionModeIOS = ExpoAV.InterruptionModeIOS;
  InterruptionModeAndroid = ExpoAV.InterruptionModeAndroid;
}

// Configure notifications for Android
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const { width, height } = Dimensions.get("window");
const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME_BASE_DATE = new Date(2000, 0, 1, 0, 0, 0, 0);
const NOTIFICATION_CHANNEL_ID = "reminder-alarm";
const DAY_TO_JS_DAY = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

// Responsive sizing helper
const scale = (size) => {
  const baseWidth = 375;
  const baseHeight = 812;
  const scaleFactor = Math.min(width / baseWidth, height / baseHeight);
  return Math.round(size * Math.min(scaleFactor, 1.5));
};

const createTimeDate = (hours, minutes) => {
  const date = new Date(TIME_BASE_DATE);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const formatTimeInput = (date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

const normalizeTimeInput = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const parseTimeInput = (value) => {
  const match = value.trim().match(/^(\d{1,2}):?(\d{1,2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return createTimeDate(hours, minutes);
};

export default function Index() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isAlarmRinging, setIsAlarmRinging] = useState(false);
  const [sound, setSound] = useState(null);
  const [webAudio, setWebAudio] = useState(null);
  const [debugLog, setDebugLog] = useState("Ready");
  const [soundSource, setSoundSource] = useState("none");
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);

  // Medication state
  const [medications, setMedications] = useState([]);
  const [activeAlarm, setActiveAlarm] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(false);

  // Clear All Confirmation Modal
  const [showClearModal, setShowClearModal] = useState(false);

  // Form state
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medNotes, setMedNotes] = useState("");
  const [medTime, setMedTime] = useState(() => {
    const now = new Date();
    return createTimeDate(now.getHours(), now.getMinutes());
  });
  const [medTimeText, setMedTimeText] = useState(() => {
    const now = new Date();
    return formatTimeInput(now);
  });
  const [selectedDays, setSelectedDays] = useState(DAYS_OF_WEEK);
  const [medIcon, setMedIcon] = useState("💊");

  // TEST ALARM STATE
  const [testAlarmCountdown, setTestAlarmCountdown] = useState(0);
  const [isTestAlarmActive, setIsTestAlarmActive] = useState(false);
  const testAlarmInterval = useRef(null);
  const medicationsRef = useRef([]);
  const appStateRef = useRef(AppState.currentState);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const moveAnim = useRef(new Animated.Value(0)).current;

  const dogImage = "https://media.giphy.com/media/3o7aTskHEUdgCQAXde/giphy.gif";
  const iconOptions = [
    "💊",
    "💉",
    "🧪",
    "🩺",
    "❤️",
    "🧬",
    "🫀",
    "🧠",
    "🦷",
    "👁️",
    "🦴",
    "💪",
  ];

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      appStateRef.current = nextAppState;
      setAppState(nextAppState);

      if (nextAppState === "active") {
        console.log("App came to foreground, checking missed alarms...");
        const now = new Date();
        checkMedications(now, medicationsRef.current);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Request notification permissions on Android
  useEffect(() => {
    if (Platform.OS !== "web") {
      void initializeNotifications();
    }
  }, []);

  const requestNotificationPermissions = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.log("Notification permissions not granted");
        setNotificationPermission(false);
        return;
      }
      setNotificationPermission(true);
      console.log("✅ Notification permissions granted");
    } catch (error) {
      console.log("Error requesting notification permissions:", error);
    }
  };

  const configureNotificationChannel = async () => {
    if (Platform.OS !== "android") return;

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: "Medication reminders",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 1000, 1000, 1000],
      sound: "default",
    });
  };

  const initializeNotifications = async () => {
    await requestNotificationPermissions();
    await configureNotificationChannel();
  };

  useEffect(() => {
    medicationsRef.current = medications;
  }, [medications]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      checkMedications(now, medicationsRef.current);
    }, 1000);

    loadSound();
    loadSavedMedications();

    // Web audio unlock
    if (Platform.OS === "web") {
      const unlockAudio = () => {
        if (webAudio) {
          webAudio.muted = false;
          webAudio.volume = 1;
          setAudioUnlocked(true);
        }
      };
      document.addEventListener("click", unlockAudio, { once: true });
      document.addEventListener("touchstart", unlockAudio, { once: true });

      return () => {
        document.removeEventListener("click", unlockAudio);
        document.removeEventListener("touchstart", unlockAudio);
      };
    }

    return () => {
      clearInterval(timer);
      if (sound) {
        sound.unloadAsync();
      }
      if (webAudio) {
        webAudio.pause();
        webAudio.currentTime = 0;
      }
      if (testAlarmInterval.current) {
        clearInterval(testAlarmInterval.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isAlarmRinging) {
      startAlarmAnimation();
    } else {
      stopAlarmAnimation();
    }
  }, [isAlarmRinging]);

  const scheduleMedicationNotifications = async (medication) => {
    if (Platform.OS === "web") return [];

    const timeSource = medication.timeObj
      ? medication.timeObj
      : parseTimeInput(medication.time);

    if (!timeSource) return [];

    const hour = timeSource.getHours();
    const minute = timeSource.getMinutes();
    const selectedDays = new Set(
      (medication.days || [])
        .map((day) => DAY_TO_JS_DAY[day])
        .filter((dayIndex) => dayIndex !== undefined),
    );
    const notificationIds = [];

    const now = new Date();
    const horizonDays = 366;
    for (let offset = 0; offset < horizonDays && notificationIds.length < 30; offset++) {
      const occurrence = new Date(now);
      occurrence.setDate(now.getDate() + offset);
      occurrence.setHours(hour, minute, 0, 0);

      if (!selectedDays.has(occurrence.getDay())) {
        continue;
      }
      if (occurrence <= now) {
        continue;
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `⏰ ${medication.icon} ${medication.name} reminder`,
          body: `Dosage: ${medication.dosage || "Take as prescribed"}${
            medication.notes ? `\n${medication.notes}` : ""
          }`,
          sound: "default",
          priority: Notifications.AndroidNotificationPriority.HIGH,
          channelId: NOTIFICATION_CHANNEL_ID,
          data: { medicationId: medication.id },
        },
        trigger: {
          date: occurrence,
          channelId: NOTIFICATION_CHANNEL_ID,
        },
      });

      notificationIds.push(notificationId);
    }

    return notificationIds;
  };

  const cancelMedicationNotifications = async (medication) => {
    if (Platform.OS === "web") return;

    const ids = medication?.notificationIds || [];
    await Promise.all(
      ids.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
      ),
    );
  };

  const loadSavedMedications = async () => {
    try {
      if (Platform.OS === "web") {
        const saved = localStorage.getItem("medications");
        if (saved) {
          const parsed = JSON.parse(saved);
          parsed.forEach((med) => {
            if (med.time) {
              const [hours, minutes] = med.time.split(":");
              med.timeObj = createTimeDate(
                parseInt(hours, 10),
                parseInt(minutes, 10),
              );
            }
            const today = new Date().toDateString();
            if (med.lastTriggerDate !== today) {
              med.triggered = false;
            }
          });
          setMedications(parsed);
          console.log("Loaded medications:", parsed.length);
        }
      } else {
        const parsed = medicationsRef.current;
        if (parsed.length) {
          const needsSync = parsed.some(
            (med) =>
              !Array.isArray(med.notificationIds) ||
              med.notificationIds.length === 0,
          );
          if (needsSync) {
            const updatedMedications = [];
            for (const med of parsed) {
              if (
                Array.isArray(med.notificationIds) &&
                med.notificationIds.length > 0
              ) {
                updatedMedications.push(med);
                continue;
              }

              const notificationIds =
                await scheduleMedicationNotifications(med);
              updatedMedications.push({ ...med, notificationIds });
            }

            medicationsRef.current = updatedMedications;
            setMedications(updatedMedications);
          }
        }
      }
    } catch (error) {
      console.log("Error loading medications:", error);
    }
  };

  const saveMedications = (newMedications) => {
    try {
      if (Platform.OS === "web") {
        const toSave = newMedications.map((med) => {
          const { timeObj, ...rest } = med;
          return {
            ...rest,
            time:
              rest.time ||
              (timeObj
                ? timeObj.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : null),
          };
        });
        localStorage.setItem("medications", JSON.stringify(toSave));
        console.log("Medications saved:", toSave.length);
      }
    } catch (error) {
      console.log("Error saving medications:", error);
    }
  };

  const loadSound = () => {
    try {
      if (Platform.OS === "web") {
        const audio = new window.Audio("/alarm.mp3");
        audio.loop = true;
        audio.preload = "auto";
        audio.volume = 1.0;

        audio.oncanplaythrough = () => {
          console.log("✅ Audio loaded");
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

      if (Audio) {
        Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          interruptionModeIOS: InterruptionModeIOS.DoNotMix,
          interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: false,
        }).catch(() => {});

        Audio.Sound.createAsync(require("../assets/alarm.mp3"), {
          shouldPlay: false,
          isLooping: true,
          volume: 1.0,
        })
          .then(({ sound }) => {
            setSound(sound);
            setDebugLog("✅ Native audio loaded");
            setSoundSource("native");
          })
          .catch((err) => {
            console.log("Native audio error:", err);
          });
      }
    } catch (error) {
      console.log("Error loading sound:", error);
    }
  };

  const playSound = async () => {
    try {
      if (Platform.OS === "web" && webAudio) {
        if (!audioUnlocked) {
          webAudio.muted = false;
          webAudio.volume = 1;
          setAudioUnlocked(true);
        }
        webAudio.currentTime = 0;
        const playPromise = webAudio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      } else if (sound) {
        await sound.setVolumeAsync(1.0);
        await sound.replayAsync();
      }
    } catch (error) {
      console.log("Error playing sound:", error);
    }
  };

  const stopSound = async () => {
    try {
      if (Platform.OS === "web" && webAudio) {
        webAudio.pause();
        webAudio.currentTime = 0;
      } else if (sound) {
        await sound.stopAsync();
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

  const checkMedications = (
    now,
    currentMedications = medicationsRef.current,
  ) => {
    const dayOfWeek = now.getDay();
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const currentDay = dayNames[dayOfWeek];
    const today = now.toDateString();

    (currentMedications || []).forEach((med) => {
      if (med.triggered && med.lastTriggerDate === today) return;
      if (!med.timeObj) return;

      const medHour = med.timeObj.getHours();
      const medMinute = med.timeObj.getMinutes();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentSecond = now.getSeconds();

      const timeMatches =
        currentHour === medHour && currentMinute === medMinute;
      const secondCheck = currentSecond === 0 || currentSecond === 1;

      if (timeMatches && secondCheck) {
        if (med.days && med.days.includes(currentDay)) {
          console.log(`💊 Medication alarm triggered: ${med.name}`);
          triggerMedicationAlarm(med);
        }
      }
    });
  };

  const triggerAlarm = (title, message) => {
    setIsAlarmRinging(true);
    setDebugLog(`🔔 ${title}!`);
    playSound();

    if (Platform.OS !== "web") {
      Vibration.vibrate([1000, 1000, 1000], true);
    }

    Alert.alert(`⏰ ${title}`, message, [
      { text: "✅ OK", onPress: () => stopAlarm() },
    ]);
  };

  const triggerMedicationAlarm = (medication) => {
    const today = new Date().toDateString();
    const currentList = medicationsRef.current.length
      ? medicationsRef.current
      : medications;

    const updatedMedications = currentList.map((med) =>
      med.id === medication.id
        ? { ...med, triggered: true, lastTriggerDate: today }
        : med,
    );
    medicationsRef.current = updatedMedications;
    setMedications(updatedMedications);
    saveMedications(updatedMedications);

    setActiveAlarm(medication);
    setIsAlarmRinging(true);
    setDebugLog(`🔔 ${medication.icon} ${medication.name} reminder!`);
    playSound();

    if (Platform.OS !== "web") {
      Vibration.vibrate([1000, 1000, 1000], true);
    }

    Alert.alert(
      `⏰ ${medication.icon} Time for ${medication.name}!`,
      `Dosage: ${medication.dosage || "Take as prescribed"}\n${medication.notes || ""}`,
      [
        { text: "💊 Taken!", onPress: () => markAsTaken(medication.id) },
        { text: "⏰ Snooze 5min", onPress: () => snoozeAlarm(medication.id) },
        { text: "❌ Dismiss", onPress: () => stopAlarm(), style: "cancel" },
      ],
    );
  };

  const markAsTaken = (id) => {
    const today = new Date().toDateString();
    const currentList = medicationsRef.current.length
      ? medicationsRef.current
      : medications;
    const updatedMedications = currentList.map((med) =>
      med.id === id
        ? {
            ...med,
            triggered: true,
            lastTriggerDate: today,
            lastTaken: new Date().toLocaleTimeString(),
          }
        : med,
    );
    medicationsRef.current = updatedMedications;
    setMedications(updatedMedications);
    saveMedications(updatedMedications);
    stopAlarm();
    const med = currentList.find((m) => m.id === id);
    setDebugLog(`✅ ${med?.name || "Medication"} taken!`);
  };

  const snoozeAlarm = (id) => {
    stopAlarm();
    const currentList = medicationsRef.current.length
      ? medicationsRef.current
      : medications;
    const med = currentList.find((m) => m.id === id);
    if (med && med.timeObj) {
      const snoozeTime = new Date(med.timeObj);
      snoozeTime.setMinutes(snoozeTime.getMinutes() + 5);
      const updatedMedications = currentList.map((m) =>
        m.id === id ? { ...m, timeObj: snoozeTime, triggered: false } : m,
      );
      medicationsRef.current = updatedMedications;
      setMedications(updatedMedications);
      saveMedications(updatedMedications);
      setDebugLog(`⏰ ${med.name} snoozed for 5 minutes`);
      Alert.alert(
        "⏰ Snoozed",
        `${med.name} will remind you again in 5 minutes`,
      );
    }
  };

  const stopAlarm = async () => {
    setIsAlarmRinging(false);
    setActiveAlarm(null);
    await stopSound();
    if (Platform.OS !== "web") {
      Vibration.cancel();
    }
  };

  const startTestAlarm = () => {
    if (isTestAlarmActive) return;

    setIsTestAlarmActive(true);
    setTestAlarmCountdown(10);
    setDebugLog("⏰ Test alarm starting... 10s");

    if (testAlarmInterval.current) {
      clearInterval(testAlarmInterval.current);
    }

    testAlarmInterval.current = setInterval(() => {
      setTestAlarmCountdown((prev) => {
        const newCount = prev - 1;
        if (newCount <= 0) {
          clearInterval(testAlarmInterval.current);
          testAlarmInterval.current = null;
          setIsTestAlarmActive(false);
          setTestAlarmCountdown(0);
          triggerAlarm("⏰ TEST ALARM!", "10 second test alarm completed!");
          return 0;
        }
        setDebugLog(`⏰ Test alarm in ${newCount}s`);
        return newCount;
      });
    }, 1000);
  };

  const handleTimeTextChange = (value) => {
    const normalized = normalizeTimeInput(value);
    setMedTimeText(normalized);

    const parsedTime = parseTimeInput(normalized);
    if (parsedTime) {
      setMedTime(parsedTime);
    }
  };

  const addMedication = async () => {
    if (!medName.trim()) {
      Alert.alert("Error", "Please enter medication name");
      return;
    }

    const parsedTime = parseTimeInput(medTimeText);
    if (!parsedTime) {
      Alert.alert("Error", "Please enter time as HH:MM, like 15:40");
      return;
    }

    if (selectedDays.length === 0) {
      Alert.alert("Error", "Please select at least one day");
      return;
    }

    const newMed = {
      id: Date.now().toString(),
      name: medName.trim(),
      dosage: medDosage.trim(),
      notes: medNotes.trim(),
      icon: medIcon,
      days: selectedDays,
      time: parsedTime.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      timeObj: new Date(parsedTime),
      triggered: false,
      lastTaken: null,
      lastTriggerDate: null,
    };

    let notificationIds = [];
    try {
      notificationIds = await scheduleMedicationNotifications(newMed);
    } catch (error) {
      console.log("Error scheduling medication notifications:", error);
    }

    const medicationToSave = { ...newMed, notificationIds };
    const updatedMedications = [...medications, medicationToSave];
    medicationsRef.current = updatedMedications;
    setMedications(updatedMedications);
    saveMedications(updatedMedications);

    setMedName("");
    setMedDosage("");
    setMedNotes("");
    setMedTime(() => {
      const now = new Date();
      return createTimeDate(now.getHours(), now.getMinutes());
    });
    setMedTimeText(() => {
      const now = new Date();
      return formatTimeInput(now);
    });
    setSelectedDays(DAYS_OF_WEEK);
    setShowAddModal(false);
    setDebugLog(`✅ Added ${medName}`);

    Alert.alert(
      "✅ Added",
      `${medIcon} ${medName} reminder set for ${newMed.time} on ${selectedDays.join(", ")}`,
    );
  };

  const deleteMedication = async (id) => {
    Alert.alert(
      "Delete Reminder",
      "Are you sure you want to delete this medication reminder?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const medToDelete = medications.find((med) => med.id === id);
            await cancelMedicationNotifications(medToDelete);
            const updatedMedications = medications.filter(
              (med) => med.id !== id,
            );
            medicationsRef.current = updatedMedications;
            setMedications(updatedMedications);
            saveMedications(updatedMedications);
            setDebugLog(`🗑️ Deleted medication`);
          },
        },
      ],
    );
  };

  const toggleDay = (day) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter((d) => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // FIXED FOR ANDROID - Removed "px" from outputRange
  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const moveInterpolate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, 50],
  });

  const renderMedication = ({ item }) => (
    <View style={styles.medicationCard}>
      <View style={styles.medIconContainer}>
        <Text style={styles.medIcon}>{item.icon}</Text>
      </View>
      <View style={styles.medInfo}>
        <Text style={styles.medName}>{item.name}</Text>
        <Text style={styles.medDetails}>
          ⏰ {item.time} • {item.days.join(", ")}
        </Text>
        {item.dosage && <Text style={styles.medDosage}>💊 {item.dosage}</Text>}
        {item.notes && <Text style={styles.medNotes}>📝 {item.notes}</Text>}
        {item.lastTaken && (
          <Text style={styles.medLastTaken}>
            ✅ Last taken: {item.lastTaken}
          </Text>
        )}
        {item.triggered &&
          item.lastTriggerDate === new Date().toDateString() && (
            <Text style={styles.medTakenToday}>✅ Taken today</Text>
          )}
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => deleteMedication(item.id)}
      >
        <Text style={styles.deleteButtonText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.timeContainer}>
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
            <Text style={styles.dateText}>
              {currentTime.toLocaleDateString([], {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </Text>
            {Platform.OS !== "web" && (
              <Text style={styles.appStateText}>
                📱 App:{" "}
                {appState === "active" ? "🟢 Foreground" : "🔴 Background"}
              </Text>
            )}
          </View>

          <View style={styles.debugContainer}>
            <Text style={styles.debugText}>📱 {debugLog}</Text>
            <Text
              style={[
                styles.debugText,
                { fontSize: scale(12), color: "#95a5a6" },
              ]}
            >
              💊 {medications.length} reminders •
              {Platform.OS === "web"
                ? ` Sound: ${audioUnlocked ? "✅" : "🔒"}`
                : ` Sound: ${soundSource === "native" ? "✅" : "⚠️"}`}
              {isAlarmRinging && " 🔔 RINGING!"}
              {isTestAlarmActive && ` ⏱️ ${testAlarmCountdown}s`}
              {Platform.OS !== "web" &&
                notificationPermission &&
                " 🔔 Notifications ON"}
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
              style={[
                styles.dogImage,
                isAlarmRinging && styles.dogImageRinging,
              ]}
              resizeMode="contain"
            />
          </Animated.View>

          {isAlarmRinging && activeAlarm && (
            <View style={styles.alarmRingingContainer}>
              <Text style={styles.alarmRingingText}>
                {activeAlarm.icon} {activeAlarm.name}!
              </Text>
              <Text style={styles.alarmSubText}>
                {activeAlarm.dosage || "Take as prescribed"}
              </Text>
              {activeAlarm.notes && (
                <Text style={styles.alarmNotesText}>
                  📝 {activeAlarm.notes}
                </Text>
              )}
            </View>
          )}

          {isAlarmRinging && !activeAlarm && (
            <View style={styles.alarmRingingContainer}>
              <Text style={styles.alarmRingingText}>🔔 ALARM RINGING!</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, styles.testButton]}
            onPress={startTestAlarm}
            disabled={isTestAlarmActive || isAlarmRinging}
          >
            <Text style={styles.buttonText}>
              {isTestAlarmActive
                ? `⏰ Test Alarm ${testAlarmCountdown}s`
                : "⏰ Test Alarm (10s)"}
            </Text>
          </TouchableOpacity>

          <View style={styles.medicationsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>💊 My Reminders</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setShowAddModal(true)}
              >
                <Text style={styles.addButtonText}>+ Add</Text>
              </TouchableOpacity>
            </View>

            {medications.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No reminders set</Text>
                <Text style={styles.emptyStateSubText}>
                  Tap "+ Add" to create a medication reminder
                </Text>
              </View>
            ) : (
              <FlatList
                data={medications}
                renderItem={renderMedication}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                style={styles.medicationList}
              />
            )}
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: "#f39c12" }]}
              onPress={playSound}
            >
              <Text style={styles.buttonText}>🔊 Test Sound</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: "#e74c3c" }]}
              onPress={() => setShowClearModal(true)}
            >
              <Text style={styles.buttonText}>🗑️ Clear All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>

        {/* Clear All Confirmation Modal */}
        <Modal
          visible={showClearModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowClearModal(false)}
          statusBarTranslucent={true}
        >
          <View style={styles.clearModalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowClearModal(false)}
            />
            <View style={styles.clearModalContent}>
              <Text style={styles.clearModalTitle}>⚠️ Clear All Reminders</Text>
              <Text style={styles.clearModalText}>
                Are you sure you want to delete ALL medication reminders?
              </Text>
              <Text style={styles.clearModalSubText}>
                This action cannot be undone.
              </Text>
              <View style={styles.clearModalButtons}>
                <TouchableOpacity
                  style={[
                    styles.clearModalButton,
                    styles.clearModalCancelButton,
                  ]}
                  onPress={() => setShowClearModal(false)}
                >
                  <Text style={styles.clearModalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.clearModalButton,
                    styles.clearModalConfirmButton,
                  ]}
                  onPress={async () => {
                    await Promise.all(
                      medications.map((med) =>
                        cancelMedicationNotifications(med),
                      ),
                    );
                    medicationsRef.current = [];
                    setMedications([]);
                    saveMedications([]);
                    setDebugLog("🗑️ All reminders cleared");
                    setShowClearModal(false);
                  }}
                >
                  <Text
                    style={[styles.clearModalButtonText, { color: "white" }]}
                  >
                    Yes, Clear All
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Add Medication Modal */}
        <Modal
          visible={showAddModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowAddModal(false)}
          statusBarTranslucent={true}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowAddModal(false)}
            />
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>💊 Add Medication</Text>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setShowAddModal(false)}
                >
                  <Text style={styles.modalCloseButtonText}>✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView
                style={styles.modalScroll}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.iconSelector}>
                  <Text style={styles.modalLabel}>Select Icon:</Text>
                  <View style={styles.iconGrid}>
                    {iconOptions.map((icon) => (
                      <TouchableOpacity
                        key={icon}
                        style={[
                          styles.iconOption,
                          medIcon === icon && styles.iconOptionSelected,
                        ]}
                        onPress={() => setMedIcon(icon)}
                      >
                        <Text style={styles.iconOptionText}>{icon}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Medication Name *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Enter medication name"
                    placeholderTextColor="#666"
                    value={medName}
                    onChangeText={setMedName}
                  />
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Dosage</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g., 1 tablet, 2 pills"
                    placeholderTextColor="#666"
                    value={medDosage}
                    onChangeText={setMedDosage}
                  />
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Notes</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea]}
                    placeholder="Additional instructions or notes"
                    placeholderTextColor="#666"
                    value={medNotes}
                    onChangeText={setMedNotes}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Time *</Text>
                  <TextInput
                    style={styles.timeInput}
                    placeholder="15:40"
                    placeholderTextColor="#666"
                    value={medTimeText}
                    onChangeText={handleTimeTextChange}
                    keyboardType="number-pad"
                    maxLength={5}
                    returnKeyType="done"
                  />
                  <Text style={styles.timeHelpText}>
                    Type in 24-hour format, for example 15:40
                  </Text>
                </View>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalLabel}>Days *</Text>
                  <View style={styles.daysContainer}>
                    {DAYS_OF_WEEK.map((day) => (
                      <TouchableOpacity
                        key={day}
                        style={[
                          styles.dayButton,
                          selectedDays.includes(day) &&
                            styles.dayButtonSelected,
                        ]}
                        onPress={() => toggleDay(day)}
                      >
                        <Text
                          style={[
                            styles.dayButtonText,
                            selectedDays.includes(day) &&
                              styles.dayButtonTextSelected,
                          ]}
                        >
                          {day}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalCancelButton]}
                  onPress={() => setShowAddModal(false)}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalSaveButton]}
                  onPress={addMedication}
                >
                  <Text style={styles.modalButtonText}>💾 Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#1a1a2e",
  },
  container: {
    flex: 1,
    backgroundColor: "#1a1a2e",
  },
  scrollContent: {
    padding: scale(16),
    alignItems: "center",
    paddingBottom: scale(40),
  },
  bottomPadding: {
    height: scale(20),
  },
  timeContainer: {
    alignItems: "center",
    marginTop: scale(10),
    marginBottom: scale(8),
  },
  timeText: {
    fontSize: Math.min(width * 0.15, scale(72)),
    fontWeight: "bold",
    color: "#00d2ff",
  },
  dateText: {
    fontSize: Math.min(width * 0.04, scale(18)),
    color: "#bdc3c7",
    marginTop: scale(4),
  },
  appStateText: {
    fontSize: scale(11),
    color: "#95a5a6",
    marginTop: scale(4),
  },
  debugContainer: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: scale(12),
    paddingVertical: scale(6),
    borderRadius: scale(8),
    marginVertical: scale(4),
    alignItems: "center",
    width: "100%",
  },
  debugText: {
    color: "#f1c40f",
    fontSize: scale(13),
    fontFamily: Platform.OS === "web" ? "monospace" : "monospace",
    textAlign: "center",
  },
  dogContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: Math.min(width * 0.35, scale(180)),
    height: Math.min(width * 0.35, scale(180)),
    marginVertical: scale(8),
  },
  dogImage: {
    width: "100%",
    height: "100%",
    borderRadius: scale(20),
  },
  dogImageRinging: {
    borderWidth: scale(4),
    borderColor: "#ff6b6b",
  },
  alarmRingingContainer: {
    backgroundColor: "#ff4757",
    paddingHorizontal: scale(16),
    paddingVertical: scale(12),
    borderRadius: scale(10),
    marginVertical: scale(8),
    alignItems: "center",
    width: "100%",
  },
  alarmRingingText: {
    fontSize: Math.min(width * 0.055, scale(26)),
    fontWeight: "bold",
    color: "white",
    textAlign: "center",
  },
  alarmSubText: {
    fontSize: Math.min(width * 0.04, scale(18)),
    color: "white",
    marginTop: scale(4),
  },
  alarmNotesText: {
    fontSize: Math.min(width * 0.035, scale(16)),
    color: "white",
    marginTop: scale(4),
    opacity: 0.9,
  },
  testButton: {
    backgroundColor: "#3498db",
    width: "100%",
    marginVertical: scale(8),
  },
  medicationsSection: {
    width: "100%",
    marginTop: scale(8),
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: scale(8),
    paddingHorizontal: scale(4),
  },
  sectionTitle: {
    fontSize: Math.min(width * 0.05, scale(20)),
    fontWeight: "bold",
    color: "white",
  },
  addButton: {
    backgroundColor: "#2ecc71",
    paddingHorizontal: scale(14),
    paddingVertical: scale(6),
    borderRadius: scale(20),
  },
  addButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: Math.min(width * 0.04, scale(15)),
  },
  medicationList: {
    width: "100%",
  },
  medicationCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: scale(12),
    padding: scale(10),
    marginBottom: scale(8),
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
  },
  medIconContainer: {
    width: Math.min(width * 0.12, scale(44)),
    height: Math.min(width * 0.12, scale(44)),
    borderRadius: Math.min(width * 0.06, scale(22)),
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: scale(10),
  },
  medIcon: {
    fontSize: Math.min(width * 0.06, scale(22)),
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: Math.min(width * 0.045, scale(16)),
    fontWeight: "bold",
    color: "white",
  },
  medDetails: {
    fontSize: Math.min(width * 0.03, scale(11)),
    color: "#95a5a6",
    marginTop: scale(2),
  },
  medDosage: {
    fontSize: Math.min(width * 0.035, scale(12)),
    color: "#2ecc71",
    marginTop: scale(2),
  },
  medNotes: {
    fontSize: Math.min(width * 0.03, scale(11)),
    color: "#f39c12",
    marginTop: scale(2),
  },
  medLastTaken: {
    fontSize: Math.min(width * 0.03, scale(10)),
    color: "#3498db",
    marginTop: scale(2),
  },
  medTakenToday: {
    fontSize: Math.min(width * 0.03, scale(10)),
    color: "#2ecc71",
    marginTop: scale(2),
    fontWeight: "bold",
  },
  deleteButton: {
    width: Math.min(width * 0.08, scale(28)),
    height: Math.min(width * 0.08, scale(28)),
    borderRadius: Math.min(width * 0.04, scale(14)),
    backgroundColor: "rgba(255,0,0,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButtonText: {
    color: "#ff6b6b",
    fontSize: Math.min(width * 0.045, scale(15)),
    fontWeight: "bold",
  },
  emptyState: {
    padding: scale(24),
    alignItems: "center",
  },
  emptyStateText: {
    fontSize: Math.min(width * 0.045, scale(16)),
    color: "#95a5a6",
  },
  emptyStateSubText: {
    fontSize: Math.min(width * 0.035, scale(12)),
    color: "#666",
    marginTop: scale(4),
  },
  buttonContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: scale(8),
    marginTop: scale(12),
    width: "100%",
  },
  button: {
    paddingHorizontal: scale(16),
    paddingVertical: scale(10),
    borderRadius: scale(25),
    minWidth: Math.min(width * 0.25, scale(110)),
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  buttonText: {
    color: "white",
    fontSize: Math.min(width * 0.035, scale(14)),
    fontWeight: "bold",
  },
  // Clear Modal Styles - FIXED
  clearModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  clearModalContent: {
    backgroundColor: "#2d2d44",
    borderRadius: scale(20),
    padding: scale(24),
    width: width * 0.85,
    maxWidth: scale(400),
    alignItems: "center",
    borderWidth: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  clearModalTitle: {
    fontSize: scale(22),
    fontWeight: "bold",
    color: "#ff6b6b",
    marginBottom: scale(12),
  },
  clearModalText: {
    fontSize: scale(16),
    color: "white",
    textAlign: "center",
    marginBottom: scale(8),
  },
  clearModalSubText: {
    fontSize: scale(14),
    color: "#95a5a6",
    textAlign: "center",
    marginBottom: scale(16),
  },
  clearModalButtons: {
    flexDirection: "row",
    gap: scale(10),
    width: "100%",
  },
  clearModalButton: {
    flex: 1,
    paddingVertical: scale(12),
    borderRadius: scale(10),
    alignItems: "center",
  },
  clearModalCancelButton: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  clearModalConfirmButton: {
    backgroundColor: "#e74c3c",
  },
  clearModalButtonText: {
    color: "white",
    fontSize: scale(16),
    fontWeight: "bold",
  },
  // Add Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: "#2d2d44",
    borderRadius: scale(20),
    padding: scale(16),
    width: width * 0.92,
    maxWidth: scale(420),
    maxHeight: height * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: scale(12),
  },
  modalTitle: {
    fontSize: scale(20),
    fontWeight: "bold",
    color: "white",
  },
  modalCloseButton: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCloseButtonText: {
    color: "white",
    fontSize: scale(18),
    fontWeight: "bold",
  },
  modalScroll: {
    maxHeight: height * 0.6,
  },
  modalInputGroup: {
    marginBottom: scale(12),
  },
  modalLabel: {
    color: "#bdc3c7",
    fontSize: scale(13),
    marginBottom: scale(4),
  },
  modalInput: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: scale(8),
    padding: scale(10),
    color: "white",
    fontSize: scale(15),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalTextArea: {
    height: scale(70),
    textAlignVertical: "top",
  },
  timeInput: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: scale(8),
    padding: scale(12),
    color: "white",
    fontSize: scale(16),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    letterSpacing: 1,
  },
  timeHelpText: {
    color: "#95a5a6",
    fontSize: scale(11),
    marginTop: scale(4),
  },
  timePickerButton: {
    backgroundColor: "rgba(255,255,255,0.08)",
    padding: scale(12),
    borderRadius: scale(8),
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  timePickerText: {
    color: "white",
    fontSize: scale(16),
    textAlign: "center",
  },
  dateTimePicker: {
    marginTop: scale(8),
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: scale(8),
  },
  daysContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: scale(6),
  },
  dayButton: {
    paddingHorizontal: scale(10),
    paddingVertical: scale(6),
    borderRadius: scale(20),
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  dayButtonSelected: {
    backgroundColor: "#2ecc71",
    borderColor: "#2ecc71",
  },
  dayButtonText: {
    color: "#95a5a6",
    fontSize: scale(11),
  },
  dayButtonTextSelected: {
    color: "white",
  },
  iconSelector: {
    marginBottom: scale(12),
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: scale(6),
    marginTop: scale(4),
  },
  iconOption: {
    width: Math.min(width * 0.1, scale(38)),
    height: Math.min(width * 0.1, scale(38)),
    borderRadius: Math.min(width * 0.05, scale(19)),
    backgroundColor: "rgba(255,255,255,0.08)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  iconOptionSelected: {
    borderColor: "#2ecc71",
    backgroundColor: "rgba(46,204,113,0.2)",
  },
  iconOptionText: {
    fontSize: scale(18),
  },
  modalButtons: {
    flexDirection: "row",
    gap: scale(8),
    marginTop: scale(12),
  },
  modalButton: {
    flex: 1,
    paddingVertical: scale(10),
    borderRadius: scale(10),
    alignItems: "center",
  },
  modalCancelButton: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  modalSaveButton: {
    backgroundColor: "#2ecc71",
  },
  modalButtonText: {
    color: "white",
    fontSize: scale(15),
    fontWeight: "bold",
  },
});
