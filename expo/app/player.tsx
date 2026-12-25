import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { Icon } from "@/components/scooobi/Icon";
import { ArtistCard, CreditsCard, VideoPreviewCard } from "@/components/scooobi/PlayerSections";
import { SeekBar } from "@/components/scooobi/SeekBar";
import { T } from "@/components/scooobi/T";
import { useToast } from "@/components/ui/Toast";
import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { audioAvailable } from "@/lib/scooobi/audio-engine";
import { findTrack, useCatalog } from "@/lib/scooobi/catalog";
import { lyricIndexAt, sleepLabel } from "@/lib/scooobi/format";
import { upNext, usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";

/** Now playing: the artwork, the timeline and the transport, then lyrics, the video, the artist, the credits and what plays next. */
export default function PlayerScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { width, height } = useWindowDimensions();
  const player = usePlayer();
  const catalog = useCatalog();
  const track = findTrack(catalog, player.current);
  const following = findTrack(catalog, upNext(player)[0]);
  const artist = track?.artistId ? catalog.artists.find((a) => a.id === track.artistId) : undefined;
  const video = track?.songId ? catalog.videos.find((v) => v.id === track.songId) : undefined;
  const timer = sleepLabel(player);
  const liked = track ? player.liked.includes(track.id) : false;
  const art = Math.min(width - 48, 420, height * 0.42);
  const timed = track?.lyrics.some((line) => line.t != null) ?? false;
  const sung = track ? lyricIndexAt(track.lyrics, player.position) : -1;
  // The preview follows the song: the line being sung leads, with the next few under it.
  const first = Math.max(0, sung);
  const lines = track ? track.lyrics.slice(first, first + (timed ? 4 : 6)) : [];

  if (!track) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <T weight="bold" className="text-[20px]">Nothing playing</T>
        <T className="mt-stack text-center text-muted-foreground">Choose a song to get started.</T>
        <Pressable onPress={() => router.back()} accessibilityRole="button" className="mt-margin min-h-[48px] items-center justify-center rounded-full bg-primary px-group active:opacity-80">
          <T weight="bold" className="text-primary-foreground">Find music</T>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <LinearGradient colors={[track.color, c.background]} locations={[0, 0.7]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: height * 0.9 }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ ...readable, paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
          <View>
            <View className="min-h-[48px] flex-row items-center px-stack">
              <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close player" className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60">
                <Icon name="chevron.down" size={28} />
              </Pressable>
              <View className="flex-1 items-center">
                <T weight="bold" className="text-[11px] uppercase tracking-[2px] text-foreground/70">Now playing</T>
                <T weight="bold" numberOfLines={1} className="text-[13px]">{track.album}</T>
              </View>
              <Pressable onPress={() => player.set({ menuTrack: track.id })} accessibilityRole="button" accessibilityLabel="More" className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60">
                <Icon name="ellipsis" size={24} />
              </Pressable>
            </View>
            <View className="items-center pt-inset">
              <Cover src={track.cover} color={track.color} size={art} radius={10} />
            </View>
            <View className="px-[24px] pt-group">
              <View className="flex-row items-center gap-item">
                <View className="flex-1">
                  <T weight="black" numberOfLines={1} className="text-[24px] leading-[30px]">{track.title}</T>
                  <Pressable
                    onPress={() => {
                      router.back();
                      router.push(`/artist/${track.artistId}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Go to ${track.artist}`}
                    className="min-h-[32px] justify-center active:opacity-60"
                  >
                    <T numberOfLines={1} className="text-[16px] text-foreground/75">{track.artist}</T>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => {
                    tick();
                    const on = player.toggleLike(track.id);
                    toast.show({ message: on ? "Added to Liked Songs" : "Removed from Liked Songs" });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={liked ? "Remove from Liked Songs" : "Add to Liked Songs"}
                  className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
                >
                  <Icon name={liked ? "heart.fill" : "heart"} size={28} color={liked ? c.primary : c.foreground} />
                </Pressable>
              </View>
              <View className="pt-stack">
                <SeekBar position={player.position} duration={player.duration || track.duration} onSeek={player.seek} />
              </View>
              <View className="flex-row items-center justify-between pt-stack">
                <Pressable onPress={() => { tick(); player.set({ shuffle: !player.shuffle }); }} accessibilityRole="button" accessibilityState={{ selected: player.shuffle }} accessibilityLabel="Shuffle" className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60">
                  <Icon name="shuffle" size={24} color={player.shuffle ? c.primary : c.foreground} />
                </Pressable>
                <Pressable onPress={() => { tick(); player.previous(); }} accessibilityRole="button" accessibilityLabel="Previous" className="min-h-[56px] min-w-[56px] items-center justify-center active:opacity-60">
                  <Icon name="backward.end.fill" size={34} />
                </Pressable>
                <Pressable
                  onPress={() => { impact(); player.toggle(); }}
                  accessibilityRole="button"
                  accessibilityLabel={player.playing ? "Pause" : "Play"}
                  className="h-[68px] w-[68px] items-center justify-center rounded-full bg-foreground active:opacity-80"
                >
                  <Icon name={player.playing ? "pause.fill" : "play.fill"} size={36} color={c.background} />
                </Pressable>
                <Pressable onPress={() => { tick(); player.next(); }} accessibilityRole="button" accessibilityLabel="Next" className="min-h-[56px] min-w-[56px] items-center justify-center active:opacity-60">
                  <Icon name="forward.end.fill" size={34} />
                </Pressable>
                <Pressable onPress={() => { tick(); player.set({ repeat: !player.repeat }); }} accessibilityRole="button" accessibilityState={{ selected: player.repeat }} accessibilityLabel="Repeat this song" className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60">
                  <Icon name="repeat" size={24} color={player.repeat ? c.primary : c.foreground} />
                </Pressable>
              </View>
              <View className="flex-row items-center pt-stack">
                <Pressable
                  onPress={() => player.set({ sleepOpen: true })}
                  accessibilityRole="button"
                  accessibilityLabel={timer ? `Sleep timer, ${timer}` : "Sleep timer"}
                  className="min-h-[48px] min-w-[48px] flex-row items-center gap-stack active:opacity-60"
                >
                  <Icon name="moon.zzz" size={22} color={timer ? c.primary : c.foreground} />
                  {timer ? <T weight="bold" className="text-[13px] text-primary" style={{ fontVariant: ["tabular-nums"] }}>{timer}</T> : undefined}
                </Pressable>
                <View className="flex-1" />
                <Pressable onPress={() => player.set({ shareTrack: track.id, shareMode: "song" })} accessibilityRole="button" accessibilityLabel="Share" className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60">
                  <Icon name="square.and.arrow.up" size={22} />
                </Pressable>
                <Pressable onPress={() => router.push("/queue")} accessibilityRole="button" accessibilityLabel="Queue" className="min-h-[48px] min-w-[48px] items-end justify-center active:opacity-60">
                  <Icon name="list.bullet.indent" size={24} />
                </Pressable>
              </View>
              {!audioAvailable ? (
                <T className="pt-item text-center text-[13px] text-muted-foreground">Sound needs the latest version of the app. Update Scooobi to listen.</T>
              ) : !track.src ? (
                <T className="pt-item text-center text-[13px] text-muted-foreground">This song has no audio yet.</T>
              ) : undefined}
            </View>

            {lines.length ? (
              <Pressable
                onPress={() => router.push("/lyrics")}
                accessibilityRole="button"
                accessibilityLabel="Show full lyrics"
                className="mx-inset mt-group rounded-card p-inset active:opacity-80"
                style={{ backgroundColor: track.color }}
              >
                <View className="flex-row items-center pb-stack">
                  <T weight="bold" className="flex-1 text-[15px]">Lyrics</T>
                  <View className="min-h-[32px] flex-row items-center gap-inline rounded-full bg-background/30 px-item">
                    <T weight="bold" className="text-[13px]">Show lyrics</T>
                    <Icon name="chevron.right" size={16} />
                  </View>
                </View>
                {lines.map((line, index) => (
                  <T
                    key={`${first + index}`}
                    weight="bold"
                    className={timed && first + index !== sung ? "pb-stack text-[22px] leading-[28px] text-background/55" : "pb-stack text-[22px] leading-[28px]"}
                  >
                    {line.l}
                  </T>
                ))}
              </Pressable>
            ) : (
              <View className="mx-inset mt-group rounded-card p-inset" style={{ backgroundColor: track.color }}>
                <T weight="bold" className="text-[15px]">Lyrics</T>
                <T className="pt-stack text-foreground/75">Lyrics aren’t available for this release yet.</T>
              </View>
            )}
            {video ? <VideoPreviewCard item={video} /> : undefined}
            {artist ? <ArtistCard artist={artist} /> : undefined}
            {track.songId ? <CreditsCard track={track} /> : undefined}
            {following ? (
              <Pressable onPress={() => router.push("/queue")} accessibilityRole="button" accessibilityLabel={`Next up: ${following.title} by ${following.artist}. Open queue`} className="mx-inset mt-group min-h-[72px] flex-row items-center gap-item rounded-card bg-card px-inset py-item active:opacity-80">
                <Cover src={following.cover} color={following.color} size={48} radius={4} />
                <View className="flex-1">
                  <T weight="bold" className="text-[11px] uppercase tracking-[1.5px] text-muted-foreground">Next up</T>
                  <T weight="medium" numberOfLines={1} className="text-[16px]">{following.title}</T>
                  <T numberOfLines={1} className="text-[13px] text-muted-foreground">{following.artist}</T>
                </View>
                <Icon name="chevron.right" size={20} color={c.mutedForeground} />
              </Pressable>
            ) : undefined}
          </View>
      </ScrollView>
    </View>
  );
}
