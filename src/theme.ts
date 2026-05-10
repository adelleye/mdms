import { createTheme } from "@mui/material/styles";

export const gridLeakTheme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
    },
  },
  typography: {
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif',
    h1: {
      fontFamily: '"Fraunces", "Iowan Old Style", Georgia, serif',
      fontSize: "32px",
      fontWeight: 500,
      lineHeight: 1.1,
      letterSpacing: 0,
    },
    h2: {
      fontFamily: '"Fraunces", "Iowan Old Style", Georgia, serif',
      fontSize: "18px",
      fontWeight: 500,
      lineHeight: 1.2,
      letterSpacing: 0,
    },
    h3: {
      fontFamily: '"Fraunces", "Iowan Old Style", Georgia, serif',
      fontSize: "20px",
      fontWeight: 500,
      lineHeight: 1.2,
      letterSpacing: 0,
    },
    body1: {
      fontSize: "14px",
      lineHeight: 1.45,
      letterSpacing: 0,
    },
    body2: {
      fontSize: "13px",
      lineHeight: 1.45,
      letterSpacing: 0,
    },
    caption: {
      fontSize: "12px",
      lineHeight: 1.2,
      letterSpacing: 0,
    },
    button: {
      fontSize: "13px",
      fontWeight: 700,
      lineHeight: 1,
      letterSpacing: 0,
      textTransform: "none",
    },
    overline: {
      fontSize: "11px",
      fontWeight: 700,
      lineHeight: 1,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
    },
  },
  components: {
    MuiButtonBase: {
      defaultProps: {
        disableRipple: true,
      },
    },
  },
});
