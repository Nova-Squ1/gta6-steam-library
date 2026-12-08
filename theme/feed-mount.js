  // The same subscription runs in the preview and the Steam library.
  function repaintNews() {
      for (const feed of mountedBars.keys()) {
        const panel=feed.querySelector(".cnf-channel-content");
        const channel=channels.find(c=>c.id===panel.dataset.channel);
        panel.replaceChildren();
        populate(panel,channel);
      }
  }
  function showLoadError(reason, minutes) {
    newsStatus = minutes
      ? (reason === "rate-limit" ? "Gitee 请求过于频繁" : "新闻加载失败") + "，将在 " + minutes + " 分钟后自动重试。"
      : "新闻加载失败，请重新打开库页面。";
    repaintNews();
  }
  followFeed(__DISTRIBUTION__, articles => {
    newsStatus = "这个栏目暂时没有文章。";
    for (const channel of channels) {
      channel.items = articles.filter(a => a.channel === channel.id).map(a => ({
        ...a, artwork: channel.id === "official" ? newsArtwork(a.url) : undefined,
        body: a.summary, kind: channel.id === "official" ? "新闻" : "版本更新"
      })).sort((a, b) => b.date.localeCompare(a.date));
    }
    if (activeReader?.open) activeReader.addEventListener("close", repaintNews, {once:true});
    else repaintNews();
  }, showLoadError).catch(e => {
    showLoadError();
    console.warn("GTA VI news subscription:", String(e));
  });
