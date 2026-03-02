import { alpha, createTheme } from "@mui/material/styles";
const accent = "#29F0C0";
export const appTheme = createTheme({
    palette: {
        mode: "dark",
        primary: {
            main: accent,
            contrastText: "#04110D"
        },
        secondary: {
            main: accent,
            contrastText: "#04110D"
        },
        background: {
            default: "#0B0F14",
            paper: "#101826"
        },
        text: {
            primary: "#E8EEF6",
            secondary: "#A9B4C1"
        },
        divider: alpha("#FFFFFF", 0.1)
    },
    spacing: 8,
    shape: {
        borderRadius: 12
    },
    typography: {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
        h1: {
            fontSize: "2.5rem",
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em"
        },
        h2: {
            fontSize: "2rem",
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.02em"
        },
        h4: {
            fontSize: "1.8rem",
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: "-0.02em"
        },
        h5: {
            fontSize: "1.35rem",
            fontWeight: 700,
            lineHeight: 1.2
        },
        h6: {
            fontSize: "1rem",
            fontWeight: 700,
            lineHeight: 1.25
        },
        subtitle1: {
            fontSize: "1rem",
            fontWeight: 600,
            lineHeight: 1.4
        },
        body1: {
            fontSize: "0.975rem",
            lineHeight: 1.55
        },
        caption: {
            fontSize: "0.8rem",
            lineHeight: 1.4,
            color: "#A9B4C1"
        }
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    backgroundColor: "#0B0F14",
                    color: "#E8EEF6"
                },
                "#root": {
                    minHeight: "100vh"
                }
            }
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: "none",
                    border: `1px solid ${alpha("#FFFFFF", 0.08)}`
                }
            }
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    backgroundColor: "#101826",
                    border: `1px solid ${alpha("#FFFFFF", 0.08)}`,
                    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.28)"
                }
            }
        },
        MuiAppBar: {
            styleOverrides: {
                root: {
                    backgroundColor: alpha("#101826", 0.92),
                    backdropFilter: "blur(16px)",
                    borderBottom: `1px solid ${alpha("#FFFFFF", 0.08)}`,
                    boxShadow: "none"
                }
            }
        },
        MuiButton: {
            defaultProps: {
                disableElevation: true
            },
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    fontWeight: 700,
                    textTransform: "none",
                    paddingInline: 18
                },
                containedPrimary: {
                    backgroundColor: accent,
                    color: "#04110D",
                    "&:hover": {
                        backgroundColor: "#43F4CA"
                    }
                },
                outlined: {
                    borderColor: alpha("#FFFFFF", 0.16),
                    color: "#E8EEF6",
                    "&:hover": {
                        borderColor: alpha(accent, 0.65),
                        backgroundColor: alpha(accent, 0.08)
                    }
                }
            }
        },
        MuiTextField: {
            defaultProps: {
                variant: "outlined"
            }
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    backgroundColor: alpha("#FFFFFF", 0.02),
                    "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: alpha("#FFFFFF", 0.14)
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                        borderColor: alpha("#FFFFFF", 0.24)
                    },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: accent,
                        borderWidth: 1
                    }
                },
                input: {
                    color: "#E8EEF6"
                }
            }
        },
        MuiInputLabel: {
            styleOverrides: {
                root: {
                    color: "#A9B4C1",
                    "&.Mui-focused": {
                        color: accent
                    }
                }
            }
        },
        MuiFormHelperText: {
            styleOverrides: {
                root: {
                    color: "#A9B4C1"
                }
            }
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    backgroundColor: alpha("#FFFFFF", 0.06),
                    color: "#E8EEF6",
                    border: `1px solid ${alpha("#FFFFFF", 0.08)}`
                }
            }
        },
        MuiTabs: {
            styleOverrides: {
                indicator: {
                    backgroundColor: accent,
                    height: 3,
                    borderRadius: 999
                }
            }
        },
        MuiTab: {
            styleOverrides: {
                root: {
                    color: "#A9B4C1",
                    fontWeight: 700,
                    textTransform: "none",
                    "&.Mui-selected": {
                        color: "#E8EEF6"
                    }
                }
            }
        }
    }
});
