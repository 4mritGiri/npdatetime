#!/bin/sh
# Build the native library for this computer, and put it where the Java and .NET packages look for it.
# For another processor: TARGET=x86_64-apple-darwin ./build.sh
set -e
cd "$(dirname "$0")"

cargo build --release --features java ${TARGET:+--target "$TARGET"}
built=${CARGO_TARGET_DIR:-target}/${TARGET:+$TARGET/}release

case $(uname -s) in
Darwin) java=macos dotnet=osx file=libnpdatetime_c.dylib ;;
Linux) java=linux dotnet=linux file=libnpdatetime_c.so ;;
*) java=windows dotnet=win file=npdatetime_c.dll ;;
esac
case ${TARGET:-$(uname -m)} in
arm64* | aarch64*) java=$java-aarch64 dotnet=$dotnet-arm64 ;;
*) java=$java-x86_64 dotnet=$dotnet-x64 ;;
esac

for folder in "../java/src/main/resources/npdatetime/native/$java" "../csharp/runtimes/$dotnet/native"; do
    mkdir -p "$folder"
    cp "$built/$file" "$folder/"
done
echo "Built $built/$file"
