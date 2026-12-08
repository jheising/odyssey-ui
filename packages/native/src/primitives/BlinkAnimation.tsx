import React, { useEffect, useRef } from "react";
import { Animated } from "react-native";
import { ViewProps } from "react-native/Libraries/Components/View/ViewPropTypes";
import { BLINK, randomBlinkDelay } from "odyssey-ui-core";

export const BlinkAnimation = (props: ViewProps & {
    disabled?: boolean;
    animationDelay?: number;
    onAnimationFinished?: () => void;
}) => {

    const animValue = useRef(new Animated.Value(0)).current;
    const anim = Animated.sequence([
        Animated.timing(animValue, {
            toValue: 1,
            duration: BLINK.appearMs,
            delay: props.animationDelay ?? randomBlinkDelay(),
            useNativeDriver: true
        }),
        Animated.loop(Animated.sequence([
            Animated.timing(animValue, {
                toValue: 0,
                duration: BLINK.flickerHalfMs,
                useNativeDriver: true
            }),
            Animated.timing(animValue, {
                toValue: 1,
                duration: BLINK.flickerHalfMs,
                useNativeDriver: true
            })
        ]), {
            iterations: BLINK.flickers
        })
    ]);

    useEffect(() => {
        startAnimation();
    }, [props.disabled]);

    function startAnimation() {
        anim.stop();
        animValue.setValue(0);

        if (props.disabled) {
            return;
        }

        anim.start(() => {
            if (props.onAnimationFinished) {
                props.onAnimationFinished();
            }
        });
    }

    return <Animated.View {...props} style={[props.style, {
        opacity: animValue
    }]} />;
};