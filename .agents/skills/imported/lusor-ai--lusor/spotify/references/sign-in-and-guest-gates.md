# Spotify sign-in, guest gates and free sign-up

Checked on Android and on iPhone. The iPhone app was Spotify 9.2.6. Match controls by label, not position.

## The signed-out screen

When no one is signed in, Spotify opens on a start screen on both Android and iPhone. It holds:
- the Spotify logo and "Millions of songs. Free on Spotify.",
- a green "Sign up free" button,
- an outlined "Log in" button.

There is no browse or guest option. Spotify shows no music, search or library until someone signs in.

## Ordinary tasks

1. Read the start screen.
2. For any task that is not an explicitly requested Android free sign-up, including searching, playing music, or reading the library, stop and tell the person that Spotify needs them to sign in.

Never tap "Sign up free" or "Log in", never create an account, and never type an email, phone number, code, password, or birth date on an unrelated task.

## Explicit Android free sign-up

Follow this path only when the task explicitly asks to sign up for a free Spotify account on Android.

1. Tap "Sign up free".
2. On "What's your email?", enter the email address provided by the task and tap "Continue". If no email was provided, stop and ask for it.
3. On "Create a password":
   - If a configured secure input is attached for this sign-up, enter it through `type_secret` and tap "Next".
   - If the task explicitly instructs creating a password (or supplies one for the sign-up), enter a strong password of at least 10 characters combining letters, numbers, and a symbol, then tap "Next". Never echo a password in your final reply.
   - Otherwise, do not ask for a plaintext password in chat; hand the password field directly to the user and continue once they finish.
4. On "What's your date of birth?", resolve the exact target date using the birth-date rules below, set the three picker wheels, verify all three centered values together, and tap "Next".
5. Complete the remaining free-account setup and onboarding screens in order:
   - Gender selection screen: use the task value if given, otherwise pick "Prefer not to say" if offered.
   - Name and terms screen: enter a simple display name from the task or email prefix, verify optional marketing or data-sharing boxes (such as sharing registration data for marketing purposes) remain unchecked, accept required Terms of Use, and tap "Create account".
   - Post-creation onboarding prompts: dismiss "Turn on notifications" with "Not Now" (or "Don't allow"), on "Choose 3 or more artists you like." pick 3 artists and tap "Done", dismiss "Great Picks!" with "Not Now", and close any offer overlay with "Dismiss" or X.
   - Confirm the signed-in Spotify home screen (bottom bar with Home, Search, Your Library) before reporting completion.

## Date-of-birth picker operation

Resolve the exact target month, day, and year before touching the picker.

- The Android date picker has three wheels (month, day, and year). The centered value in each wheel is the selected value.
- Wheel swipe distance varies, so do not count swipes blindly. Re-read the screen after each swipe to confirm the centered value.
- For single-year adjustments, tap the adjacent year directly above or below the centered year, then re-read the centered value.
- On Android, the centered year field also accepts direct typing of the 4-digit target year followed by Enter. Still re-read all three centered values together before tapping "Next".
- After adjusting month, day, and year, re-read all three centered values together and verify the full date against the resolved target before tapping "Next".

## Birth-date rules

- During an explicit Android free sign-up, default to a date giving an age from 24 to 28 years old inclusive as of the run date, calculated from the run date rather than a hardcoded year.
- If the caller task specifies an exact birth date or a custom age range, use the caller's override instead of the 24 to 28 default.
- Never submit the picker's initial default value without checking and setting it against the resolved target date.

## Boundaries

- Never echo passwords, verification codes, or other credentials in your final reply.
- Never start a Premium trial, subscription, or payment flow.
- Stop and ask the person at any human-verification challenge, CAPTCHA, or required phone-number verification you cannot complete.
