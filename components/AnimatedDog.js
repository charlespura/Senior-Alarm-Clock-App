// components/AnimatedDog.js
import { Video } from "expo-av";
import { Platform, StyleSheet, View } from "react-native";


const AnimatedDog = ({ isRinging, style }) => {
  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, style]}>
        <img
          src="https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExd2NhbjM5eHZpOGQ1c3Jjbm5nY3JvNDVnZ2xsbGZmcHp2eHp6bGZ6dSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7aTskHEUdgCQAXde/giphy.gif"
          alt="Dog animation"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
      </View>
    );
  }

  return (
    <Video
      source={require("../assets/dog.mp4")}
      style={[styles.video, style]}
      shouldPlay={isRinging}
      isLooping={true}
      resizeMode="contain"
    />
  );
};

const styles = StyleSheet.create({
  container: {
    width: 200,
    height: 200,
  },
  video: {
    width: "100%",
    height: "100%",
  },
});

export default AnimatedDog;
