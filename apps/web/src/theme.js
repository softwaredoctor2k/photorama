import { createTheme } from "@mui/material";
export const appTheme = createTheme({
    palette: {
        primary: {
            main: "#0d5c46"
        },
        secondary: {
            main: "#dd6e42"
        },
        background: {
            default: "#f4f7f2",
            paper: "#ffffff"
        }
    },
    typography: {
        fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
        h4: {
            fontWeight: 700
        }
    },
    shape: {
        borderRadius: 14
    }
});
