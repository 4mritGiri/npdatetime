package npdatetime;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** The library written in Rust, see bindings/c/src/java.rs. */
final class Native {
    static {
        load();
    }

    private Native() {}

    static native int[] toAd(int year, int month, int day);

    static native int[] fromAd(int year, int month, int day);

    static native int[] today();

    static native int[] addDays(int year, int month, int day, int days);

    static native int daysInMonth(int year, int month);

    static native String format(int year, int month, int day, String pattern);

    static native String fiscalYear(int year, int month, int day);

    static native int fiscalQuarter(int year, int month, int day);

    static native Map<String, Object> panchang(int year, int month, int day);

    static native List<Map<String, Object>> festivals(int year, boolean astronomical);

    static native void setCalendar(String json);

    static native void resetCalendar();

    static native int confirmedYear();

    /** From the property npdatetime.library, else from the jar, else from java.library.path (Android). */
    private static void load() {
        String file = System.getProperty("npdatetime.library");
        if (file != null) {
            System.load(file);
            return;
        }
        String name = System.mapLibraryName("npdatetime_c");
        String resource = "native/" + platform() + "/" + name;
        try (InputStream in = Native.class.getResourceAsStream(resource)) {
            if (in == null) {
                System.loadLibrary("npdatetime_c");
                return;
            }
            Path copy = Files.createTempFile("npdatetime", name);
            copy.toFile().deleteOnExit();
            Files.copy(in, copy, StandardCopyOption.REPLACE_EXISTING);
            System.load(copy.toAbsolutePath().toString());
        } catch (IOException e) {
            throw new IllegalStateException("npdatetime: could not unpack " + resource, e);
        }
    }

    /** linux-x86_64, macos-aarch64, windows-x86_64 and so on. */
    private static String platform() {
        String os = System.getProperty("os.name").toLowerCase(Locale.ROOT);
        String arch = System.getProperty("os.arch").toLowerCase(Locale.ROOT);
        return (os.startsWith("windows") ? "windows" : os.startsWith("mac") ? "macos" : "linux")
                + "-"
                + (arch.equals("amd64") ? "x86_64" : arch.equals("arm64") ? "aarch64" : arch);
    }
}
