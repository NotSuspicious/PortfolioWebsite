---
layout: post.njk
title: Neighborhoods
year: TBA
order: 1
role: C++ Gameplay Engineer Intern
company: E-Line Media
startDate: 2026-05-27
endDate: 2026-08-28
skills: [C++, Unreal Engine 5]
links:
  - label: Steam
    url: https://store.steampowered.com/app/3922000/Neighborhoods/
  - label: Announcement Trailer
    url: https://youtu.be/UpH6HB-Km_0
cover: media/Neighborhoods_Cover.jpeg
contributions: Designing an interior parallax mapping system for building windows.
---
## Description
**Neighborhoods** is a city-*fixer* game, spinning off the city-builder genre by focusing on revitalizing pre-existing communities instead of building one from scratch.

As a C++ Gameplay Engineer Intern, I
- Co-built an **interior parallax window system** with tech artist, lazy-rendering NPCs into 1000s of windows.
- **Supported our VFX artists** by implementing VFX and driving feature requests for our procedurally-generated building system.
## Parallax Window System
<iframe width="512" height="288" src="https://www.youtube.com/embed/4-kzG0QIAGk?si=0uK-KNLEHMpBBEDx" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
This is what my window system looks like in the Neighborhoods public game demo!

### First Iteration
![People posing in building windows](media/WindowStateManager_Windows.jpeg)
*Neighborhoods* has thousands of residents each with a simulated life and an address. I was assigned to render residents when they are in their home.

To accomplish this, I created a window render request subsystem.
- Each Window Render Request has a **priority** and **soft-pointers** to the person, its occupancy unit, and texture.
- Requests are stored in a **priority queue**, prioritizing residents that just moved in/out.
- Rendering windows is **rate-limited per tick** to prevent sudden frame drops.

How rendering works:
- When rendering a request, a transient "photo studio" is created. An actor is spawned, along with a camera and key light. The camera "takes a photo" of the person and saves it as a texture.
- Once a random window in the occupancy unit is chosen, the texture gets assigned in the window's dynamic material instance.
### Second Iteration
Now all the people are correctly rendered, but you might have noticed that they all strike the same boring pose. Believe it or not, but the residents in *Neighborhoods* have feelings too. My next task was to randomize their poses and have it reflect their `Satisfaction Level`.
![People with varying poses in building windows](media/WindowStateManager_AnimPoses.jpeg)

Before I could assign poses, I need a set of animations to select from.
- I created an `Animation Data Table` to categorize all the animations in our project.
- Used AI to label all the animations into a CSV.
- Added to our `BP Function Library` to make the table globally accessible.

Now when rendering a window, the window manager selects an animation based on the resident's satisfaction, sets the pose to the halfway point of the animation, and then proceeds to take a picture, all in a single tick.

### Third Iteration
<iframe width="512" height="288" src="https://www.youtube.com/embed/N8lMjrRKpEw?si=zgOjptXEddBlvirN" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
I animated the residents within each window by rendering animations into sprite sheets! This video has the residents animated at a higher frame rate. The video at the top of the page showcases the window system in a public demo build! You may notice the occupants in the first video have a much lower framerate for optimization.

I thought this iteration was going to be pretty easy. I had the pose to picture pipeline setup, all I had to do was take 16 pictures and put them into a sprite atlas. Seems easy enough. I wrote the code for the sprite atlas handling, and a loop that went through all the animations, but when I ran the code, every frame came out identical. I printed the bone transforms so I knew they were changing, however the pictures always stayed the same.

After days of debugging and banging my head against the wall, I found the issue deep in Unreal's Animation System. Specifically `USkinnedMeshComponent::UpdateTransformRevisionNumber`:
```
void USkinnedMeshComponent::UpdateBoneTransformRevisionNumber()
{
    if (CurrentBoneTransformFrame != GFrameCounter)
    {
        PreviousBoneTransformRevisionNumber = CurrentBoneTransformRevisionNumber;
        CurrentBoneTransformFrame = GFrameCounter;
    }
    ...
    CurrentBoneTransformRevisionNumber = PreviousBoneTransformRevisionNumber + 1;
}
```
A SkeletalMeshComponent keeps track of its pose with a revision number. Each call, the new revision number is calculated with `Previous+1`, However, `Previous` only changes if `CurrentBoneTransformFrame != GFrameCounter`. So if you called the function 16 times in a single frame, all 16 calls will calculate the same number.

The reason why the sprites didn't change is because we called all the poses on a *single tick*. Which makes sense, because apart from my very specific use case, why would you ever need to animate more than one pose per frame?

My first fix involved manually incrementing `GFrameCounter` between captures. And funnily enough, it worked! But neither my Engineering Lead nor I felt comfortable shipping code that would alter an engine-wide tick system.

Back to the drawing board. Now I could have changed the engine code, or maybe derive a class from `USkinnedMeshComponent`, called `USkinnedMeshComponent_SubTick`. Instead, I noticed the revision number is *per-component*, not global. One component can't be posed twice in a frame, but 16 components can each be posed once. So I spawned the same actor 16 times, each with a different pose and called it a day. And behold, the results!

<div class="media-grid">
<img src="media/WSM_HugFlipbook.png" alt="Flipbook sprite sheet of a resident's hug animation.">
<img src="media/WSM_ChefFlipbook.png" alt="Flipbook sprite sheet of a resident in a chef outfit animating.">
</div>

## Procedurally Generated Buildings
I was tasked with creating procedural scaffolding when new buildings go under construction.

<iframe width="512" height="288" src="https://www.youtube.com/embed/DUp0LWBydow?si=kDnW26G0UGnMgvVi" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
*The scaffolding adapt to to the height and size of the building.*

<iframe width="512" height="288" src="https://www.youtube.com/embed/DJMmg0C1o80?si=e0p3cBgCFIvS-ESx" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
*Showcase of the scaffolding blueprint.*

As my onboarding task, I implemented randomized height-based building attachments, such as fire escapes and bulletin boards.
![Buildings with Bulletin Boards showcasing the cultural involvement value.](media/BulletinBoardAttachment.jpeg)
*Bulletin Boards only show up when a building's cultural involvement value exceeds a threshold.*

<div class="media-grid">
<img src="media/FireEscape_3Story.jpeg" alt="3 story buildings with fire escapes.">
<img src="media/FireEscape_4Story.jpeg" alt="4 story buildings with fire escapes.">
</div>

*Fire Escapes are procedurally generated based on building height.*
